# TPS Tester

간단한 Node.js TPS (Transactions Per Second) 측정 도구

## 설치

```bash
npm install
```

## 사용법

### 기본 사용

```bash
# 기본 테스트 (httpbin.org에 5개 동시 요청, 10초간)
node tps-test.js

# 특정 URL 테스트
node tps-test.js --url=http://localhost:3000

# 동시성과 지속시간 설정
node tps-test.js --url=http://localhost:3000 --concurrent=20 --duration=60

# POST 요청 테스트
node tps-test.js --url=http://localhost:3000/api --method=POST
```

### 매개변수

- `--url`: 테스트할 URL (기본값: https://httpbin.org/get)
- `--concurrent`: 동시 요청 수 (기본값: 5)
- `--duration`: 테스트 지속 시간(초) (기본값: 10)
- `--method`: HTTP 메서드 (기본값: GET)

### 예제

```bash
# 로컬 서버 성능 테스트
node tps-test.js --url=http://localhost:8080/api/health --concurrent=10 --duration=30

# 높은 부하 테스트
node tps-test.js --url=http://your-api.com/endpoint --concurrent=50 --duration=120

# API 엔드포인트 테스트
node tps-test.js --url=http://localhost:3000/api/users --method=GET --duration=60
```

## 출력 정보

- **TPS**: 초당 트랜잭션 수
- **Total Requests**: 총 요청 수
- **Success Rate**: 성공률 (%)
- **Response Time**: 응답 시간 통계 (평균/최소/최대)
- **Errors**: 에러 정보

## 주의사항

- Ctrl+C로 테스트 중단 가능
- 타임아웃은 30초로 설정
- 실제 부하 테스트 시 서버 상태 모니터링 권장