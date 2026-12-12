# Keycloak SSO Lab

Keycloak로 쇼핑몰 두 개(몰 A, 몰 B)에 SSO를 적용하고, 6강에서 배운 ECDSA로 영수증에 서명하는 암호학 과제입니다. 구조는 수업 실습 코드(dweb-client-1, dweb-client-2)를 따랐습니다.

| 구성 | 주소 | 설명 |
|---|---|---|
| Keycloak 26.0 (Docker) | http://localhost:8080 | realm `SSO-Demo`, Google(학교 계정) IdP 연결 |
| 몰 A (전자제품) | http://localhost:9000 | `dweb-client-1`, 영수증 서명 확인, ECDSA 강의 예제 |
| 몰 B (패션) | http://localhost:9001 | `dweb-client-2`, 구매하면 ECDSA 서명 영수증 발급 |

확인한 것: A 로그인 후 B는 로그인 화면 없이 입장(SSO), 로그아웃 후와 새 브라우저 세션에서는 다시 로그인 필요, 로그아웃은 백채널로 다른 몰 세션까지 삭제, 영수증 내용을 바꾸면 서명 확인 실패.

## 실행

준비물: Docker Desktop, Node.js 20 이상

1. `.env.example`을 `.env`로 복사하고 관리자 비밀번호를 정한다.
2. Keycloak 실행: `docker compose up -d`
3. http://localhost:8080 관리 화면에서 Create realm → `keycloak/realm-export.json`을 올린다. 비밀값은 내보낼 때 가려지므로
   - Clients → dweb-client-1, dweb-client-2 → Credentials에서 secret을 새로 발급하고
   - Users에서 테스트 계정을 만든다 (Google 로그인을 쓰려면 Identity providers → google에 본인 Google OAuth client secret 입력)
4. `mall-a/.env.example`, `mall-b/.env.example`을 각각 `.env`로 복사하고 client secret을 넣는다.
5. 몰 실행 (터미널 두 개)
   ```
   cd mall-a && npm install && npm start
   cd mall-b && npm install && npm start
   ```
6. http://localhost:9000 에서 로그인 → http://localhost:9001 에서 로그인 버튼을 누르면 로그인 화면 없이 들어간다.

ECDSA 테스트: 루트에서 `npm test` (8개, 강의 6강 예제 값 포함)

Keycloak을 끌 때는 `docker compose stop`. `docker compose down`은 컨테이너와 함께 realm 설정도 지운다.

## 구조

```
docker-compose.yml          Keycloak 26.0 실행 (강의 5쪽)
keycloak/realm-export.json  realm, 클라이언트, Google IdP 설정 (비밀값 제외)
crypto/ecdsa.js             ECDSA 직접 구현 (유한체 역원, 점 덧셈, k·P, 서명, 검증)
crypto/ecdsa.test.js        강의 예제(E23(1,1)) 값 확인, 변조 탐지, OpenSSL 교차 확인
mall-a/app.js               몰 A: passport + openid-client 로그인, 백채널 로그아웃, 영수증 확인
mall-b/app.js               몰 B: 몰 A와 같은 로그인 + 구매 시 영수증 서명, 공개키 API
docs/                       발표 자료(pptx), 진행노트, 영상 대본, 스크린샷, 시연 영상
```

## 문서

- `docs/Keycloak_SSO_202301525.pptx` 발표 자료 (SSO 강의 순서)
- `docs/진행노트.md` 단계별로 무엇을, 왜 했는지
- `docs/영상대본.md` 발표 영상 대본
- `docs/video/` 자막을 넣은 시연 영상 (SSO 흐름, 새 브라우저 세션)
