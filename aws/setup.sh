#!/usr/bin/env bash
# Run in AWS CloudShell. Creates the private log, then one sign-in per person.
set -euo pipefail
REPO=https://raw.githubusercontent.com/snackivaofficial-blip/home-workout/main/aws
STACK=home-workout
T=$(mktemp)
curl -fsSL "$REPO/template.yaml" -o "$T"
echo "Creating the workout log in ${AWS_REGION:-your default region}. This takes about two minutes."
aws cloudformation deploy --stack-name "$STACK" --template-file "$T" --capabilities CAPABILITY_IAM --no-fail-on-empty-changeset
out() { aws cloudformation describe-stacks --stack-name "$STACK" --query "Stacks[0].Outputs[?OutputKey=='$1'].OutputValue" --output text; }
POOL=$(out UserPoolId)
for who in "First person's email" "Second person's email"; do
  read -rp "$who (Enter to skip): " mail < /dev/tty
  [ -z "$mail" ] && continue
  mail=$(printf %s "$mail" | tr 'A-Z' 'a-z' | tr -d ' ')
  aws cognito-idp admin-create-user --user-pool-id "$POOL" --username "$mail" \
    --user-attributes Name=email,Value="$mail" Name=email_verified,Value=true \
    --desired-delivery-mediums EMAIL > /dev/null && echo "  Sent a temporary password to $mail" || echo "  Could not add $mail (see the message above)"
done
echo
echo "Done. Copy this line back to Claude (nothing in it is secret):"
echo "window.CLOUD = { region: '$(out Region)', clientId: '$(out ClientId)', api: '$(out ApiUrl)' };"
