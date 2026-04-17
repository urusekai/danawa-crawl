# Danawa Crawl Tool

빌드 없이 바로 실행하는 단순한 Node.js 크롤러입니다. 다나와에서 특정 카테고리의 상품 정보를 수집합니다.

## 실행 방법

1. 프로젝트 루트에서 아래의 명령어를 실행합니다.

```powershell
npm install
node app.js
```

필요하면 실행 전에 타임아웃을 늘릴 수 있습니다.

```powershell
$env:NAVIGATION_TIMEOUT_MS=45000
node app.js
```

2. 다나와 사이트에 들어가서 원하는 카테고리 페이지로 들어갑니다.

3. `https://prod.danawa.com/list/?cate=11255834` 에서
   `cate=` 뒤의 숫자를 복사합니다.

4. 복사한 숫자를 콘솔창에 입력합니다.

5. 해당 카테고리의 상품 30개를 자동으로 수집합니다.

카테고리 번호는 아래 방식도 지원합니다.

```powershell
node .\app.js 112758
```

```powershell
"112758" | node .\app.js
```

## 배치 실행

여러 카테고리를 한 번에 실행하려면 루트의 `categories.txt`에 카테고리 번호를 한 줄씩 입력한 뒤 아래 명령어를 실행합니다.

```powershell
powershell -ExecutionPolicy Bypass -File .\run-batch.ps1
```

배치 실행 중 실패한 카테고리는 `failed-categories.txt`에 저장됩니다.

`categories.txt`가 비어 있으면 배치는 종료되며 경고만 출력합니다.

실패 목록만 다시 실행하려면 아래 명령어를 사용합니다.

```powershell
Get-Content .\failed-categories.txt | ForEach-Object { node .\app.js $_ }
```

## 크롤링 결과

`output/danawa-shopping-results.json` 파일에는 카테고리별 크롤링 결과가 아래 형식으로 저장됩니다.

```json
[
  {
    "categoryName": "노트북 전체",
    "categoryId": "112758",
    "products": [
      {
        "rank": 1,
        "image": "https://img.danuri.io/catalog-image/example.jpg",
        "url": "https://prod.danawa.com/info/?pcode=12345678&cate=112758",
        "name": "상품명",
        "price": "1,234,000",
        "priceOptions": [
          {
            "optionName": "기본 옵션",
            "price": "1,234,000"
          },
          {
            "optionName": "RAM 32GB",
            "price": "1,299,000"
          },
          {
            "optionName": "SSD 1TB",
            "price": "1,350,000"
          }
        ],
        "detailImages": [
          "https://iws.danawa.com/prod_img/example-1.jpg",
          "https://iws.danawa.com/prod_img/example-2.jpg"
        ]
      }
    ]
  }
]
```
