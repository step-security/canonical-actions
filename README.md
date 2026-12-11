[![StepSecurity Maintained Action](https://raw.githubusercontent.com/step-security/maintained-actions-assets/main/assets/maintained-action-banner.png)](https://docs.stepsecurity.io/actions/stepsecurity-maintained-actions)

# canonical-actions

A collection of reusable GitHub Actions composite workflows maintained by StepSecurity.

## Actions

| Action | Description |
|---|---|
| [`changed-files`](#changed-files) | Detect which files changed between two git refs |
| [`build-snap`](#build-snap) | Build a snap package and optionally publish it to the Snap Store |
| [`close-snap`](#close-snap) | Retire a snap from a Snap Store channel |
| [`s3-upload`](#s3-upload) | Upload a file to an S3 bucket |

---

## `changed-files`

Fetches two git refs and returns a newline-separated list of files that differ between them. Defaults to the base and head refs of the triggering pull request.

### Inputs

| Name | Required | Default | Description |
|---|---|---|---|
| `base-ref` | No | `github.base_ref` | Destination ref (e.g. target branch of a PR) |
| `head-ref` | No | `github.ref` | Source ref (e.g. incoming branch of a PR) |

### Outputs

| Name | Description |
|---|---|
| `changed-files` | Newline-separated list of changed file paths |

### Example

```yaml
jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7

      - id: diff
        uses: step-security/canonical-actions/changed-files@v1

      - run: echo "${{ steps.diff.outputs.changed-files }}"
```

---

## `build-snap`

Builds a snap using LXD (native architecture) or Snapcraft remote-build via Launchpad (foreign architecture). Optionally runs `review-tools.snap-review` on the result and publishes to the Snap Store.

### Inputs

| Name | Required | Default | Description |
|---|---|---|---|
| `publish` | No | — | Set to `true` to publish the snap after a successful build |
| `snapcraft-token` | No | — | Snapcraft store credentials with `package_access`, `package_push`, `package_release` ACLs. Required when `publish` is `true` |
| `launchpad-credentials` | No | — | Launchpad API credentials for cross-architecture remote builds |
| `launchpad-accept-public-upload` | No | `false` | Must be `true` to acknowledge that Launchpad remote builds upload source publicly |
| `publish-channel` | No | — | Comma-separated list of store channels to release to. Required when `publish` is `true` |
| `setup-lxd` | No | `true` | Set to `false` if LXD is already set up in the runner |
| `lxd-channel` | No | — | LXD snap channel to install from. Uses the runner default when omitted |
| `snapcraft-channel` | No | `stable` | Snap Store channel used to install the snapcraft CLI |
| `tools-channel` | No | `stable` | Snap Store channel used to install review-tools |
| `architecture` | No | `amd64` | Target architecture. Triggers a Launchpad remote build when it differs from the runner |
| `review` | No | `true` | Run `review-tools.snap-review` on the built snap |
| `review-opts` | No | — | Additional flags forwarded to `review-tools.snap-review` |
| `plugs-file` | No | `snap/local/plugs.json` | JSON plugs declaration for review-tools |
| `slots-file` | No | `snap/local/slots.json` | JSON slots declaration for review-tools |

### Outputs

| Name | Description |
|---|---|
| `snap-path` | Absolute path to the built `.snap` file |
| `snap-name` | Filename of the built `.snap` file |

### Example — build only

```yaml
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7

      - id: snap
        uses: step-security/canonical-actions/build-snap@v1

      - run: echo "Built ${{ steps.snap.outputs.snap-name }}"
```

### Example — build and publish

```yaml
jobs:
  release:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7

      - uses: step-security/canonical-actions/build-snap@v1
        with:
          publish: true
          publish-channel: stable
          snapcraft-token: ${{ secrets.SNAPCRAFT_TOKEN }}
```

### Example — cross-architecture build

```yaml
jobs:
  build-arm:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7

      - uses: step-security/canonical-actions/build-snap@v1
        with:
          architecture: arm64
          launchpad-credentials: ${{ secrets.LP_CREDENTIALS }}
          launchpad-accept-public-upload: true
```

### Generating Launchpad credentials

```python
#!/usr/bin/env python3
from launchpadlib.launchpad import Launchpad
from launchpadlib.credentials import UnencryptedFileCredentialStore

Launchpad.login_with(
    "build-snap", "production", version="devel",
    credential_store=UnencryptedFileCredentialStore("lp_credentials")
)
```

Store the contents of `lp_credentials` as a GitHub Actions secret.

---

## `close-snap`

Retires a snap from a given Snap Store channel, making it unavailable for new installations from that track.

### Inputs

| Name | Required | Default | Description |
|---|---|---|---|
| `name` | No | Repository name | Snap package name in the Snap Store |
| `channel` | Yes | — | Channel to retire, e.g. `latest/stable` or `1.0/edge` |
| `snapcraft-token` | Yes | — | Snapcraft credentials with `package_access`, `package_push`, `package_release` ACLs |
| `snapcraft-channel` | Yes | `stable` | Snap Store channel used to install the snapcraft CLI |

### Generating a snapcraft token

```bash
snapcraft export-login --acls package_access,package_push,package_release -
```

Store the output as a GitHub Actions secret.

### Example

```yaml
jobs:
  close:
    runs-on: ubuntu-latest
    steps:
      - uses: step-security/canonical-actions/close-snap@v1
        with:
          channel: latest/edge
          snapcraft-token: ${{ secrets.SNAPCRAFT_TOKEN }}
```

---

## `s3-upload`

Uploads a local file to an S3 bucket using the AWS CLI. Requires `AWS_ACCESS_KEY_ID` and `AWS_SECRET_ACCESS_KEY` to be set in the job environment.

### Inputs

| Name | Required | Default | Description |
|---|---|---|---|
| `path` | Yes | — | Local path to the file to upload |
| `bucket` | Yes | — | Destination S3 bucket name |
| `prefix` | No | `''` | Key prefix within the bucket (e.g. `releases/1.0`) |
| `public` | No | `false` | Set to `true` to attach a `public-read` ACL to the object |
| `storage-class` | No | `STANDARD_IA` | S3 storage class (e.g. `STANDARD`, `STANDARD_IA`, `GLACIER`) |

### Outputs

| Name | Description |
|---|---|
| `url` | HTTPS URL of the uploaded object |

### Example

```yaml
jobs:
  upload:
    runs-on: ubuntu-latest
    env:
      AWS_ACCESS_KEY_ID: ${{ secrets.AWS_ACCESS_KEY_ID }}
      AWS_SECRET_ACCESS_KEY: ${{ secrets.AWS_SECRET_ACCESS_KEY }}
    steps:
      - uses: actions/checkout@v7

      - id: upload
        uses: step-security/canonical-actions/s3-upload@v1
        with:
          path: dist/my-app.tar.gz
          bucket: my-releases-bucket
          prefix: builds
          public: true

      - run: echo "Uploaded to ${{ steps.upload.outputs.url }}"
```
