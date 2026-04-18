# Mini Diswar – API Endpoints (WordPress / Mobile App ke liye)

**Base URL:** `https://16.170.145.126/api`

Har request mein ye header bhejna zaroori hai (version 2.0.0+):
- `Content-Type: application/json`
- `X-App-Version: 2.0.0` (ya current app version)

---

## 1. Fetch all results / categories (direct)

**Method:** `GET`  
**URL:** `https://16.170.145.126/api/fetch-result-direct`

**Headers:**
```
Content-Type: application/json
X-App-Version: 2.0.0
```

**Response (example structure):**
- `data` – array of categories, har item mein `categoryname`, `result`, `date`, `mode`, etc.

**Use:** Home/drawer category list, sab results ek saath.

---

## 2. Fetch results by date + category + mode

**Method:** `GET`  
**URL:**  
`https://16.170.145.126/api/fetch-results-by-month/{date}/{title}/{mode}`

**Path parameters:**
| Param   | Format     | Example   | Description                    |
|--------|------------|-----------|--------------------------------|
| `date` | YYYY-MM-DD | 2025-02-09 | Result date                   |
| `title`| string     | Minidiswar | Category name (e.g. Minidiswar) |
| `mode` | string     | auto / manual | auto ya manual              |

**Example URL:**  
`https://16.170.145.126/api/fetch-results-by-month/2025-02-09/Minidiswar/auto`

**Headers:**
```
Content-Type: application/json
X-App-Version: 2.0.0
```

**Response (example structure):**
- `data` – array (category-wise result, times, etc.)

**Use:** Kisi ek date + category + mode ke liye results.

---

## Short list (copy-paste)

| # | Method | Endpoint |
|---|--------|----------|
| 1 | GET | `https://16.170.145.126/api/fetch-result-direct` |
| 2 | GET | `https://16.170.145.126/api/fetch-results-by-month/{date}/{title}/{mode}` |

**Required header:** `X-App-Version: 2.0.0` (version 2.0.0 se kam pe backend data nahi dega).

WordPress mobile app mein bhi same base URL + endpoints use karo, aur har request pe `X-App-Version: 2.0.0` header bhejna mat bhoolna.
