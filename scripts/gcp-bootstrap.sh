#!/usr/bin/env bash
#
# Everything on GCP that has to exist before the first release, in one idempotent script.
#
#   ./scripts/gcp-bootstrap.sh
#
# Committed and re-runnable so the deploy identity is a record, not a paragraph of commands someone once
# typed: anyone can read exactly which roles the deployer holds, and re-running it changes nothing.
#
# Needs gcloud logged in as a project owner. No service-account key is ever created.
set -euo pipefail

# The website's own project (org folder 'shared'), apart from the app's uncava-prod, so a website
# deployer can never touch the app. The org allows EU locations only (no 'global'), which is why the
# secret and the log bucket below are pinned to the function's region. The Hosting site is not named
# after the project: 'uncava-website' is held by the site in the old project.
PROJECT="${GCP_PROJECT:-uncava-website}"
REPO="${GITHUB_REPO:-nextwebspark/uncava-website}"
SITE="$(node -p 'require("./firebase.json").hosting.site')"

DEPLOY_SA="uncava-website-deployer"
ENQUIRY_SA="uncava-website-enquiry"   # the enquiry function runs as this, and it can read one secret
ENQUIRY_SECRET="RESEND_API_KEY"       # defineSecret() name in functions/src/index.ts
FUNCTION_REGION="europe-west4"        # region in functions/src/index.ts
POOL="github-pool"
PROVIDER="uncava-website-provider"

PROJECT_NUMBER="$(gcloud projects describe "$PROJECT" --format='value(projectNumber)')"
DEPLOY_SA_EMAIL="${DEPLOY_SA}@${PROJECT}.iam.gserviceaccount.com"
ENQUIRY_SA_EMAIL="${ENQUIRY_SA}@${PROJECT}.iam.gserviceaccount.com"
PROVIDER_NAME="projects/${PROJECT_NUMBER}/locations/global/workloadIdentityPools/${POOL}/providers/${PROVIDER}"

say() { printf '\n\033[1m▸ %s\033[0m\n' "$1"; }

# Firebase has no gcloud surface, so its two calls go to the REST API with the caller's own token.
firebase_api() {
    local method="$1" url="$2"
    curl -sS -X "$method" "$url" \
        -H "Authorization: Bearer $(gcloud auth print-access-token)" \
        -H "x-goog-user-project: ${PROJECT}" \
        -H 'Content-Type: application/json' \
        -w '\n%{http_code}' ${3:+-d "$3"}
}
status_of() { tail -n 1 <<<"$1"; }
body_of() { sed '$d' <<<"$1"; }

# ── Billing ───────────────────────────────────────────────────────────────────
# The enquiry function needs the pay-as-you-go (Blaze) plan, which is a linked billing account.
say "Billing"
if [ "$(gcloud billing projects describe "$PROJECT" --format='value(billingEnabled)')" = "True" ]; then
    echo "  ✓ ${PROJECT} has billing linked (Blaze)"
else
    echo "${PROJECT} has no billing account. Link one (Firebase console → Usage and billing → Blaze), then re-run." >&2
    exit 1
fi

# ── APIs ──────────────────────────────────────────────────────────────────────
say "Enabling APIs"
gcloud services enable \
    firebase.googleapis.com firebasehosting.googleapis.com \
    iam.googleapis.com iamcredentials.googleapis.com sts.googleapis.com \
    cloudfunctions.googleapis.com run.googleapis.com cloudbuild.googleapis.com \
    artifactregistry.googleapis.com secretmanager.googleapis.com eventarc.googleapis.com pubsub.googleapis.com \
    storage.googleapis.com cloudbilling.googleapis.com logging.googleapis.com \
    --project="$PROJECT"

# ── Logs ──────────────────────────────────────────────────────────────────────
# The project's _Default bucket was created in 'global', and a bucket cannot move. The function's
# request logs carry visitors' IP addresses, so _Default is routed into a bucket in the EU instead.
# _Required (admin audit logs, no visitor data) cannot be rerouted and stays where Google keeps it.
say "Logs"
LOG_BUCKET="website-logs"
if gcloud logging buckets describe "$LOG_BUCKET" --location="$FUNCTION_REGION" --project="$PROJECT" &>/dev/null; then
    echo "  ✓ log bucket ${LOG_BUCKET} exists in ${FUNCTION_REGION}"
else
    gcloud logging buckets create "$LOG_BUCKET" --location="$FUNCTION_REGION" --retention-days=30 \
        --project="$PROJECT" --description="uncava.com logs, kept in the EU"
    echo "  ✓ created log bucket ${LOG_BUCKET} in ${FUNCTION_REGION}"
fi
gcloud logging sinks update _Default \
    "logging.googleapis.com/projects/${PROJECT}/locations/${FUNCTION_REGION}/buckets/${LOG_BUCKET}" \
    --project="$PROJECT" --quiet >/dev/null
echo "  ✓ _Default logs go to ${LOG_BUCKET}"

# ── Firebase and the Hosting site ─────────────────────────────────────────────
say "Firebase"
RESPONSE="$(firebase_api GET "https://firebase.googleapis.com/v1beta1/projects/${PROJECT}")"
if [ "$(status_of "$RESPONSE")" = 200 ]; then
    echo "  ✓ ${PROJECT} is a Firebase project"
else
    RESPONSE="$(firebase_api POST "https://firebase.googleapis.com/v1beta1/projects/${PROJECT}:addFirebase" '{}')"
    [ "$(status_of "$RESPONSE")" = 200 ] || { body_of "$RESPONSE"; exit 1; }
    OPERATION="$(body_of "$RESPONSE" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>console.log(JSON.parse(s).name))')"
    until body_of "$(firebase_api GET "https://firebase.googleapis.com/v1beta1/${OPERATION}")" | grep -q '"done": true'; do
        sleep 3
    done
    echo "  ✓ added Firebase to ${PROJECT}"
fi

# A site of its own, so this website never shares a release history with anything else in the project.
RESPONSE="$(firebase_api GET "https://firebasehosting.googleapis.com/v1beta1/projects/${PROJECT}/sites/${SITE}")"
if [ "$(status_of "$RESPONSE")" = 200 ]; then
    echo "  ✓ Hosting site '${SITE}' exists"
else
    RESPONSE="$(firebase_api POST "https://firebasehosting.googleapis.com/v1beta1/projects/${PROJECT}/sites?siteId=${SITE}" '{}')"
    if [ "$(status_of "$RESPONSE")" != 200 ]; then
        body_of "$RESPONSE"
        echo "Site ids are global. If '${SITE}' is taken, change hosting.site in firebase.json and re-run." >&2
        exit 1
    fi
    echo "  ✓ created Hosting site '${SITE}' (https://${SITE}.web.app)"
fi

# ── Deploy service account ────────────────────────────────────────────────────
say "Deploy service account"
if gcloud iam service-accounts describe "$DEPLOY_SA_EMAIL" --project="$PROJECT" &>/dev/null; then
    echo "  ✓ ${DEPLOY_SA} exists"
else
    gcloud iam service-accounts create "$DEPLOY_SA" --project="$PROJECT" \
        --display-name="uncava.com deploys (uncava-website)"
fi

# Hosting admin is the whole job. serviceUsageConsumer only lets firebase-tools confirm the Hosting API
# is enabled before it uploads; it cannot enable or disable anything.
for ROLE in roles/firebasehosting.admin roles/serviceusage.serviceUsageConsumer; do
    gcloud projects add-iam-policy-binding "$PROJECT" \
        --member="serviceAccount:${DEPLOY_SA_EMAIL}" --role="$ROLE" --condition=None --quiet >/dev/null
    echo "  ✓ deployer has ${ROLE}"
done

# ── Enquiry function ──────────────────────────────────────────────────────────
# Its own runtime identity, so the function can read the Resend key and nothing else in the project.
say "Enquiry function"
if gcloud iam service-accounts describe "$ENQUIRY_SA_EMAIL" --project="$PROJECT" &>/dev/null; then
    echo "  ✓ ${ENQUIRY_SA} exists"
else
    gcloud iam service-accounts create "$ENQUIRY_SA" --project="$PROJECT" \
        --display-name="uncava.com enquiry form (runtime)"
fi

if gcloud secrets describe "$ENQUIRY_SECRET" --project="$PROJECT" &>/dev/null; then
    echo "  ✓ secret ${ENQUIRY_SECRET} exists"
else
    gcloud secrets create "$ENQUIRY_SECRET" --project="$PROJECT" \
        --replication-policy=user-managed --locations="$FUNCTION_REGION"
    echo "  ✓ created secret ${ENQUIRY_SECRET} (empty: add the key, see the steps below)"
fi
gcloud secrets add-iam-policy-binding "$ENQUIRY_SECRET" --project="$PROJECT" --quiet \
    --member="serviceAccount:${ENQUIRY_SA_EMAIL}" --role=roles/secretmanager.secretAccessor >/dev/null
echo "  ✓ ${ENQUIRY_SA} can read ${ENQUIRY_SECRET}, and no other secret"

# Deploying a 2nd-gen function: create and update it (functions + Cloud Run), make it publicly
# invocable by turning off the service's invoker IAM check (run.admin; the org policy forbids an
# allUsers binding), and clean up old build images (artifactregistry).
for ROLE in roles/cloudfunctions.admin roles/run.admin roles/artifactregistry.admin; do
    gcloud projects add-iam-policy-binding "$PROJECT" \
        --member="serviceAccount:${DEPLOY_SA_EMAIL}" --role="$ROLE" --condition=None --quiet >/dev/null
    echo "  ✓ deployer has ${ROLE}"
done
# The deployer may run the function as its runtime identity, and no other.
gcloud iam service-accounts add-iam-policy-binding "$ENQUIRY_SA_EMAIL" --project="$PROJECT" --quiet \
    --member="serviceAccount:${DEPLOY_SA_EMAIL}" --role=roles/iam.serviceAccountUser >/dev/null
echo "  ✓ deployer may act as ${ENQUIRY_SA} only"
# firebase-tools refuses any functions deploy unless the deployer may act as the App Engine default
# account, even when the function runs as its own. That account holds no roles here; keep it so. A
# project that never had App Engine has no such account, so there is nothing to allow.
APPENGINE_SA_EMAIL="${PROJECT}@appspot.gserviceaccount.com"
if gcloud iam service-accounts describe "$APPENGINE_SA_EMAIL" --project="$PROJECT" &>/dev/null; then
    gcloud iam service-accounts add-iam-policy-binding "$APPENGINE_SA_EMAIL" \
        --project="$PROJECT" --quiet \
        --member="serviceAccount:${DEPLOY_SA_EMAIL}" --role=roles/iam.serviceAccountUser >/dev/null
    echo "  ✓ deployer passes firebase-tools' App Engine account check"
else
    echo "  ✓ no App Engine default account in ${PROJECT}; nothing to allow"
fi
# firebase-tools reads the secret's version and policy at deploy time; scoped to this one secret.
gcloud secrets add-iam-policy-binding "$ENQUIRY_SECRET" --project="$PROJECT" --quiet \
    --member="serviceAccount:${DEPLOY_SA_EMAIL}" --role=roles/secretmanager.admin >/dev/null
echo "  ✓ deployer manages ${ENQUIRY_SECRET} only"
# Cloud Build builds a 2nd-gen function as the Compute Engine default account, which a project
# created after mid-2024 leaves without roles; the build fails without this one.
gcloud projects add-iam-policy-binding "$PROJECT" --condition=None --quiet \
    --member="serviceAccount:${PROJECT_NUMBER}-compute@developer.gserviceaccount.com" \
    --role=roles/cloudbuild.builds.builder >/dev/null
echo "  ✓ the function build account can build"
# The function build runs as that account, so the deployer must be allowed to act as it too.
gcloud iam service-accounts add-iam-policy-binding \
    "${PROJECT_NUMBER}-compute@developer.gserviceaccount.com" --project="$PROJECT" --quiet \
    --member="serviceAccount:${DEPLOY_SA_EMAIL}" --role=roles/iam.serviceAccountUser >/dev/null
echo "  ✓ deployer may act as the function build account"

# ── Workload Identity Federation ──────────────────────────────────────────────
say "Workload Identity Federation"
if ! gcloud iam workload-identity-pools describe "$POOL" --location=global --project="$PROJECT" &>/dev/null; then
    gcloud iam workload-identity-pools create "$POOL" --location=global \
        --display-name="GitHub Actions" --project="$PROJECT"
fi

if gcloud iam workload-identity-pools providers describe "$PROVIDER" \
        --workload-identity-pool="$POOL" --location=global --project="$PROJECT" &>/dev/null; then
    echo "  ✓ provider '${PROVIDER}' exists"
else
    gcloud iam workload-identity-pools providers create-oidc "$PROVIDER" \
        --workload-identity-pool="$POOL" --location=global --project="$PROJECT" \
        --display-name="uncava.com (uncava-website)" \
        --issuer-uri="https://token.actions.githubusercontent.com" \
        --attribute-mapping="google.subject=assertion.sub,attribute.repository=assertion.repository" \
        --attribute-condition="assertion.repository == '${REPO}'"
fi

# Only this repository may impersonate the deployer. Without the condition above AND this binding, any
# GitHub repository could mint a token for this pool.
gcloud iam service-accounts add-iam-policy-binding "$DEPLOY_SA_EMAIL" \
    --role=roles/iam.workloadIdentityUser --project="$PROJECT" --quiet \
    --member="principalSet://iam.googleapis.com/projects/${PROJECT_NUMBER}/locations/global/workloadIdentityPools/${POOL}/attribute.repository/${REPO}" >/dev/null
echo "  ✓ only ${REPO} may impersonate ${DEPLOY_SA}"

# ── What is left for a human ──────────────────────────────────────────────────
cat <<EOF

────────────────────────────────────────────────────────────────────────────────
Done. What remains is deliberately manual.

1. GitHub repository variables — identifiers, not secrets:

     gh variable set GCP_WORKLOAD_IDENTITY_PROVIDER --repo ${REPO} --body '${PROVIDER_NAME}'
     gh variable set GCP_SERVICE_ACCOUNT            --repo ${REPO} --body '${DEPLOY_SA_EMAIL}'
     gh variable set FIREBASE_PROJECT_ID            --repo ${REPO} --body '${PROJECT}'

   Once uncava.com is connected (step 3), also:

     gh variable set PUBLIC_BASE_URL                --repo ${REPO} --body 'https://uncava.com'

2. GitHub → Settings → Environments → production: required reviewer, deployment branches limited
   to 'main' (Release and Deploy are both dispatched from it).
   Settings → Rules → a tag ruleset on 'v*' blocking update and deletion.

3. Firebase console → Hosting → site '${SITE}' → Add custom domain: uncava.com, then www.uncava.com
   redirecting to it. Records in Cloudflare as DNS only (grey cloud). See README, "Domains and DNS".

4. The enquiry form's Resend key. In the Resend account the app already uses (uncava.com is verified
   there), create an API key with "Sending access" restricted to uncava.com, then:

     printf '%s' 're_…' | gcloud secrets versions add ${ENQUIRY_SECRET} --project=${PROJECT} --data-file=-

   Until it has a version the deploy fails, by design: a form that silently drops enquiries is worse.

Then ship: Actions → Release → Run workflow.
EOF
