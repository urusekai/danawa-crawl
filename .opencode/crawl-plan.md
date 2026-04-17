# 다나와 카테고리 크롤링 배치 실행 계획

## 실행 방법

1. `categories.txt`에 카테고리 번호를 한 줄씩 입력합니다.
2. 아래 명령으로 배치 크롤링을 실행합니다.

```powershell
powershell -ExecutionPolicy Bypass -File .\run-batch.ps1
```

- `categories.txt`가 비어 있으면 배치는 실행하지 않고 경고만 출력합니다.
- `app.js`는 `node .\app.js 112758` 형태의 인자 실행과 stdin 입력도 지원합니다.

## 파일 구조

- `app.js` : 단일 카테고리 크롤링 실행
- `categories.txt` : 배치 실행할 카테고리 목록
- `failed-categories.txt` : 실패한 카테고리 목록
- `output/danawa-shopping-results.json` : 크롤링 결과 누적 저장
- `run-batch.ps1` : 카테고리 반복 실행 스크립트

## 재시도 방법

실패 목록만 다시 실행합니다.

```powershell
Get-Content .\failed-categories.txt | ForEach-Object { node .\app.js $_ }
```
