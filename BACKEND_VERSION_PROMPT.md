# Backend API – Version 2.0.0 Fix (Frontend ke hisaab se)

Frontend ab version **2.0.0** pe hai aur har API request ke saath version header bhej raha hai. Backend ko is hisaab se update karna hai.

---

## 1. Request headers jo frontend bhej raha hai

Har API request mein ye headers aate hain:

| Header           | Example value | Description                    |
|------------------|---------------|--------------------------------|
| `X-App-Version`  | `2.0.0`       | App version (required check)   |
| `Content-Type`   | `application/json` |                      |
| `x-app-source`   | `mobile`      | (httpClient wale calls mein)   |
| `x-platform`     | `ios` / `android` | (httpClient wale calls mein) |

**Important:** `X-App-Version` har relevant API call pe bheja ja raha hai (direct axios aur httpClient dono se).

---

## 2. Backend par kya implement karna hai

### 2.1 Minimum version rule

- **Rule:** Agar request mein `X-App-Version` **2.0.0 se kam** hai (ya header hi nahi hai), to **API data mat do**.
- **Kya karna hai:**
  - `X-App-Version` header read karo.
  - Version ko compare karo: **minimum required version = 2.0.0**.
  - Agar version < 2.0.0 **ya** header missing:
    - Response: **403 Forbidden** (ya 426 Upgrade Required – niche dekho)  
    - Body mein clear message, jaise: `"App update required. Please update to version 2.0.0 or higher."`
  - Agar version >= 2.0.0: normal API response (data wapas do).

### 2.2 Version compare ka logic (example)

- Version string format: `"major.minor.patch"` (e.g. `"2.0.0"`, `"1.9.0"`).
- Compare semantically:
  - `1.0.0`, `1.9.9` → reject (data mat do).
  - `2.0.0`, `2.0.1`, `2.1.0` → allow (data do).

Agar backend pe already semantic-version compare utility hai to wahi use karo; nahi to simple string split karke major/minor/patch compare kar sakte ho.

---

## 3. Kaunse endpoints par ye check lagana hai

Frontend se ye APIs call hoti hain, in sab par version check lagao:

1. **GET** `/api/fetch-result-direct`  
   - Use: category/list, results list (fetchallresults, FetchAllCategory).
2. **GET** `/api/fetch-results-by-month/:date/:title/:mode`  
   - Use: date + category + mode se results (FetchResultsWithDate, fetchMinidiswarData).

Agar aur bhi endpoints hain jo isi app se use ho rahe hain, to un par bhi same `X-App-Version` check laga do.

---

## 4. Optional: Force update (OTA) ke liye 426 response

Frontend already **426 Upgrade Required** handle karta hai (httpClient interceptor). Agar tum chahte ho ki purane app version pe “force update” screen dikhe:

- **Condition:** Jab `X-App-Version` < 2.0.0 (ya minimum required version).
- **Response:**
  - Status: **426 Upgrade Required**
  - Body (example):
    ```json
    {
      "forceUpdate": true,
      "message": "A critical update is required.",
      "changelog": "Please update to the latest version for continued access.",
      "minRequiredVersion": "2.0.0"
    }
    ```
- Frontend is response pe Update screen dikhata hai; OTA update flow ke saath theek kaam karega.

Agar tum sirf “data mat do” chahte ho bina force-update screen ke, to **403** + message kaafi hai; 426 optional hai.

---

## 5. Short summary (copy-paste prompt)

```
Backend fix required:

1. Every API request now sends header: X-App-Version (e.g. "2.0.0").
2. Implement minimum version check: if X-App-Version is missing or less than "2.0.0", do NOT return API data. Return 403 (or 426) with message like "App update required. Please update to version 2.0.0 or higher."
3. Apply this check on:
   - GET /api/fetch-result-direct
   - GET /api/fetch-results-by-month/:date/:title/:mode
   (and any other endpoints used by this app)
4. Version comparison: use semantic versioning (2.0.0 >= required, 1.x.x = reject).
5. Optional: For force-update flow, return 426 with body: { forceUpdate: true, message: "...", minRequiredVersion: "2.0.0" }. Frontend already handles 426.
```

---

Is hisaab se backend fix karoge to frontend ke version 2.0.0 logic ke saath match ho jayega aur purane versions pe data nahi aayega; OTA/force update bhi theek se kaam karega agar 426 use karoge.
