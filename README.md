# Keycloak SSO Lab

암호학 과제. Keycloak으로 쇼핑몰 두 개에 SSO를 붙이고, 몰 B 영수증에 ECDSA 서명을 넣었습니다.

- Keycloak: http://localhost:8080 (realm `SSO-Demo`)
- 몰 A: http://localhost:9000 (`dweb-client-1`)
- 몰 B: http://localhost:9001 (`dweb-client-2`)

## 실행

Docker Desktop과 Node.js 20 이상이 필요합니다.

```
docker compose up -d
```

처음 실행하면 `keycloak/sso-demo-realm.json`이 자동으로 들어갑니다. 1분쯤 기다렸다가 몰을 켜면 됩니다. 터미널을 두 개 열어서 각각 실행합니다.

```
cd mall-a
npm install
cp .env.example .env
npm start
```

```
cd mall-b
npm install
cp .env.example .env
npm start
```

테스트 계정은 `alice` / `alice1234`입니다.

1. http://localhost:9000 에서 로그인합니다.
2. http://localhost:9001 에서 로그인을 누르면 로그인 화면 없이 바로 들어갑니다.
3. 몰 A에서 로그아웃하면 몰 B도 다시 로그인해야 합니다.

몰 B에서 상품을 사면 서명된 영수증이 나오고, "몰 A에서 확인"을 누르면 몰 A가 공개키로 서명을 확인합니다.

ECDSA 테스트는 루트에서 `npm test`로 돌릴 수 있습니다.

Keycloak 관리 화면은 `admin` / `admin`입니다. 위 값들은 모두 로컬 실습용입니다.

Google 로그인은 Google OAuth client secret이 있어야 해서 저장소의 realm 설정에서는 뺐습니다. 쓰려면 관리 화면 Identity providers에서 Google을 추가하면 됩니다.

## 폴더

```
docker-compose.yml          Keycloak 26.0
keycloak/                   realm 설정 (클라이언트, 테스트 계정)
crypto/ecdsa.js             ECDSA 직접 구현
crypto/ecdsa.test.js        테스트
mall-a/                     몰 A: 로그인, 영수증 확인
mall-b/                     몰 B: 로그인, 영수증 서명
```
