# Online workout log

Creates, in your own AWS account: a sign-in for each person (Cognito), one small table (DynamoDB), and the small service between them (API Gateway and Lambda). Nobody can sign up from the page, and each person can only read and change their own log.

## Set up

1. Sign in to AWS and open [CloudShell](https://console.aws.amazon.com/cloudshell/home?region=us-east-1).
2. Paste this line and press Enter. It asks for the two email addresses.

   ```
   curl -fsSL https://raw.githubusercontent.com/snackivaofficial-blip/home-workout/main/aws/setup.sh | bash
   ```
3. Copy the last line it prints into `config.js`, replacing `window.CLOUD = null;`. Nothing in that line is secret.

Each person gets an email with a temporary password and chooses their own the first time they sign in.

## Remove

Delete the `home-workout` stack in CloudFormation. The table and the sign-ins are kept on purpose, so delete those by hand if you want the logs gone.
