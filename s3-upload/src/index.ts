import * as core from '@actions/core';
import axios, {isAxiosError} from 'axios'
import * as fs from 'fs';
import * as path from 'path';
import { S3Client, ObjectCannedACL, StorageClass } from '@aws-sdk/client-s3';
import { Upload } from '@aws-sdk/lib-storage';

async function validateSubscription() {
  const eventPath = process.env.GITHUB_EVENT_PATH
  let repoPrivate: boolean | undefined

  if (eventPath && fs.existsSync(eventPath)) {
    const eventData = JSON.parse(fs.readFileSync(eventPath, 'utf8'))
    repoPrivate = eventData?.repository?.private
  }

  const upstream = 'canonical/canonical-actions/s3-upload';
  const action = process.env.GITHUB_ACTION_REPOSITORY;
  const docsUrl = 'https://docs.stepsecurity.io/actions/stepsecurity-maintained-actions';

  core.info('');
  core.info('\u001b[1;36mStepSecurity Maintained Action\u001b[0m');
  core.info(`Secure drop-in replacement for ${upstream}`);
  if (repoPrivate === false) core.info('\u001b[32m\u2713 Free for public repositories\u001b[0m');
  core.info(`\u001b[36mLearn more:\u001b[0m ${docsUrl}`);
  core.info('');

  if (repoPrivate === false) return;

  const serverUrl = process.env.GITHUB_SERVER_URL || 'https://github.com';
  const body: Record<string, string> = { action: action || '' };
  if (serverUrl !== 'https://github.com') body.ghes_server = serverUrl;
  try {
    await axios.post(
      `https://agent.api.stepsecurity.io/v1/github/${process.env.GITHUB_REPOSITORY}/actions/maintained-actions-subscription`,
      body, { timeout: 3000 }
    );
  } catch (error) {
    if (isAxiosError(error) && error.response?.status === 403) {
      core.error(`\u001b[1;31mThis action requires a StepSecurity subscription for private repositories.\u001b[0m`);
      core.error(`\u001b[31mLearn how to enable a subscription: ${docsUrl}\u001b[0m`);
      process.exit(1);
    }
    core.info('Timeout or API not reachable. Continuing to next step.');
  }
}


function createS3Client(): S3Client {
  const awsRegion =
    process.env.AWS_REGION ||
    process.env.AWS_DEFAULT_REGION ||
    'us-east-1';

  return new S3Client({
    region: awsRegion,
    followRegionRedirects: true,
    ...(process.env.AWS_ACCESS_KEY_ID
      ? {
          credentials: {
            accessKeyId: process.env.AWS_ACCESS_KEY_ID,
            secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
          },
        }
      : {}),
  });
}

function buildObjectKey(prefix: string, localPath: string): string {
  return `${prefix ? `${prefix}/` : ''}${path.basename(localPath)}`;
}

async function run(): Promise<void> {
  await validateSubscription();

  const localPath    = core.getInput('path', { required: true });
  const destBucket   = core.getInput('bucket', { required: true });
  const keyPrefix    = core.getInput('prefix');
  const publicAccess = core.getInput('public') === 'true';
  const objectTier   = (core.getInput('storage-class') || 'STANDARD') as StorageClass;

  core.debug(`Loading source from disk: ${localPath}`);
  const fileBuffer = fs.readFileSync(localPath);
  const objectKey  = buildObjectKey(keyPrefix, localPath);

  const uploadInput = {
    Bucket: destBucket,
    Key: objectKey,
    StorageClass: objectTier,
    Body: fileBuffer,
    ...(publicAccess ? { ACL: 'public-read' as ObjectCannedACL } : {}),
  };

  core.debug(`Transfer config:\n${JSON.stringify({ ...uploadInput, Body: '<Buffer>' })}`);

  const transfer = new Upload({ client: createS3Client(), params: uploadInput });
  const outcome  = await transfer.done();

  core.info(`Object available at: ${outcome.Location}`);
  core.setOutput('url', outcome.Location);
}

run().catch(err => core.setFailed(`Upload failed: ${err}`));
