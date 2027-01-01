# Adattár csatlakoztatása csomaghoz és biztonságos konténerbuild

## Áttekintés

Egy személyes vagy szervezeti csomag nem csatlakozik automatikusan egy
adattárhoz. Összekapcsoláskor a csomag oldalán megjelenhet az adattár README-je
és más adattár-információ. A csomag emellett átveheti a hozzáférési
jogosultságokat az adattártól.

## Csomag csatlakoztatása személyes fiókhoz

1. Nyisd meg a GitHubon a személyes fiókod főoldalát.
2. A jobb felső sarokban kattints a profilképre, majd a **Your profile**
   elemre.
3. A profil fejlécén kattints a **Packages** fülre.
4. Keresd meg és válaszd ki a kezelni kívánt csomagot.
5. A csomagverziók alatt kattints a **Connect repository** lehetőségre.
6. Válaszd ki az összekapcsolandó adattárat, majd kattints ismét a
   **Connect repository** gombra.

## Csomag csatlakoztatása szervezeti csomaghoz

1. Nyisd meg a szervezet GitHub-oldalát.
2. A szervezet neve alatt kattints a **Packages** fülre.
3. Keresd meg és válaszd ki a kezelni kívánt csomagot.
4. A csomagverziók alatt kattints a **Connect repository** lehetőségre.
5. Válaszd ki az adattárat, majd kattints a **Connect repository** gombra.

## Konténerképek csatlakoztatása parancssorból

Ha egy csomagot egy adattárhoz kapcsolsz, a csomag automatikusan örökölheti az
adattár hozzáférési jogosultságait. Ez az öröklés szervezeti szinten
letiltható.

### 1. A forrásadattár megadása

Add hozzá a következő sort a Dockerfile-hoz, és cseréld ki az `OWNER` és `REPO`
értékeket:

```dockerfile
LABEL org.opencontainers.image.source=https://github.com/OWNER/REPO
```

Példa:

```dockerfile
LABEL org.opencontainers.image.source=https://github.com/octocat/my-repo
```

### 2. Képfájl összeállítása és címkézése

```shell
docker build -t hello_docker .
docker images
docker tag IMAGE_NAME ghcr.io/NAMESPACE/NEW_IMAGE_NAME:TAG
docker login ghcr.io -u USERNAME
docker push ghcr.io/NAMESPACE/IMAGE-NAME:TAG
```

Példa:

```shell
docker tag 38f737a91f39 ghcr.io/octocat/hello_docker:latest
docker push ghcr.io/octocat/hello_docker:latest
```

## Csomagkapcsolat megszüntetése

1. Nyisd meg a csomag **Settings** oldalát.
2. Keresd meg a **Repository source** szakaszt.
3. Ha nincs jelen, a csomag nincs kapcsolva adattárhoz.
4. Kattints a kukaikonra a szakasz jobb felső sarkában.
5. Erősítsd meg a leválasztást.

A leválasztás eltávolítja az adattár adatait a csomag kezdőlapjáról, és
jogosultság-öröklés esetén befolyásolhatja a hozzáférést. Ez a viselkedés nem
vonatkozik egyértelműen minden Maven-csomagra.

## Csomag áthelyezése másik adattárhoz

1. Szüntesd meg a csomag jelenlegi adattárkapcsolatát.
2. Kapcsold a csomagot az új adattárhoz a felhasználói vagy szervezeti
   műveletek útmutatójával.

## Build titkok biztonságos átadása

A build secret bármilyen érzékeny adat lehet, például jelszó vagy API-token,
amelyet az alkalmazás buildfolyamata használ.

Ne használd build argumentként vagy általános környezeti változóként, mert az
érték megmaradhat a végső képrétegben. Secret mountot, SSH mountot vagy
előre definiált Git-hitelesítési titkot használj.

### Secret mount fájlból

```console
docker build --secret id=aws,src=$HOME/.aws/credentials .
```

Dockerfile:

```dockerfile
RUN --mount=type=secret,id=aws \
    AWS_SHARED_CREDENTIALS_FILE=/run/secrets/aws \
    aws s3 cp ...
```

### Secret mount környezeti változóból

```console
docker build --secret id=kube,env=KUBECONFIG .
```

Amikor a titok ID-je és a környezeti változó neve azonos, az `env` paraméter
elhagyható:

```console
docker build --secret id=API_TOKEN .
```

### Célfájl vagy környezeti változó

```dockerfile
RUN --mount=type=secret,id=aws,target=/root/.aws/credentials \
    aws sts get-caller-identity
```

```dockerfile
RUN --mount=type=secret,id=aws-key-id,env=AWS_ACCESS_KEY_ID \
    --mount=type=secret,id=aws-secret-key,env=AWS_SECRET_ACCESS_KEY \
    aws sts get-caller-identity
```

## SSH mount

Privát Git-adattár klónozásához SSH socketet vagy kulcsot adhatunk át
ideiglenesen:

```console
docker buildx build --ssh default .
```

Dockerfile:

```dockerfile
# syntax=docker/dockerfile:1
FROM alpine
ADD git@github.com:OWNER/PRIVATE_REPO.git /src/
```

## Privát Git-adattár távoli build contextként

BuildKit két előre definiált Git-titkot támogat:

- `GIT_AUTH_TOKEN`: GitHubhoz és más, `x-access-token` alapú providerhez.
- `GIT_AUTH_HEADER`: egyedi HTTP Authorization fejléc bármelyik providerhez.

### GitHub példa

```console
export GIT_AUTH_TOKEN=$(gh auth token)
docker build \
  --secret id=GIT_AUTH_TOKEN \
  https://github.com/example/todo-app.git
```

Dockerfile-ban:

```dockerfile
FROM alpine
ADD https://github.com/example/todo-app.git /src
```

### Egyedi Authorization fejléc

```console
export GIT_AUTH_HEADER="Basic $(echo -n "gitlab-ci-token:${CI_JOB_TOKEN}" | base64)"
docker build \
  --secret id=GIT_AUTH_HEADER \
  https://gitlab.com/example/todo-app.git
```

## Több hoszt kezelése

```console
export GITHUB_TOKEN=$(gh auth token)
export GITLAB_AUTH_HEADER="Basic $(echo -n "gitlab-ci-token:${CI_JOB_TOKEN}" | base64)"

docker build \
  --secret id=GIT_AUTH_TOKEN.github.com,env=GITHUB_TOKEN \
  --secret id=GIT_AUTH_HEADER.gitlab.com,env=GITLAB_AUTH_HEADER \
  https://github.com/example/todo-app.git
```

## Ellenőrző lista

- Ne legyenek valódi tokenek vagy jelszavak a dokumentumban vagy Dockerfile-ban.
- Ne adj tovább titkot build argumentként.
- Ne maradjon titok az előállított képrétegben.
- Csak a buildhez szükséges ideiglenes mountot használj.
- Konténerhez mindig add meg az `org.opencontainers.image.source` címkét.
- Leválasztás előtt ellenőrizd a jogosultsági öröklés hatását.
