# HFL × YangCheng Customer API
# ឯកសារតភ្ជាប់ API អតិថិជន
# HFL × 扬城客户接口文档

Version: 1.0 Draft

## 1. System Responsibility / តួនាទីប្រព័ន្ធ / 系统职责

HFL is the master system for customer management.
HFL ជាប្រព័ន្ធមេសម្រាប់បង្កើត និងគ្រប់គ្រងអតិថិជន។
HFL 是客户主数据管理系统。

YangCheng manages warehouse and logistics data.
YangCheng គ្រប់គ្រងឃ្លាំង និងទិន្នន័យដឹកជញ្ជូន។
扬城负责仓库及物流数据管理。

## 2. Authentication / សុវត្ថិភាព / 接口认证

Authorization: Bearer <TOKEN>
Accept: application/json
Content-Type: application/json

HTTPS required.
Separate scoped tokens required.

## 3. Customer Codes API / លេខកូដអតិថិជន / 客户编码

GET /api/partner/china/customer-codes
Scope: china:customers:read

Returns registered customer codes, not customer names.
បង្ហាញតែលេខកូដអតិថិជន មិនបង្ហាញឈ្មោះ។
仅返回客户编码，不返回客户姓名。

Example:
    {"version":1,"total":1,"customers":[{"customer_code":"HFL9999"}]}

Maximum export: 1000 records.
Active status is not guaranteed by this endpoint.

## 4. Customer Validation API / ផ្ទៀងផ្ទាត់អតិថិជន / 客户验证

POST /api/partner/china/customers/validate
Scope: china:customers:validate

Request:
    {"customer_id":"HFL9999","shipping_mark":"HFL9999"}

Valid:
    {"valid":true}

Invalid:
    {"valid":false}

Customer must exist and be active, with matching registered ID and code,
a nonempty name and no reserved test prefix.

អតិថិជនត្រូវមានក្នុង HFL និងមានស្ថានភាព Active។
客户必须存在于 HFL 系统且处于启用状态。

Shipping mark mapping requires partner confirmation.
ត្រូវបញ្ជាក់ Shipping Mark ជាមួយខាងចិន។
唛头规则需双方确认。

## 5. HTTP Status Codes

200: Successful request
401: Missing or invalid authentication
403: Forbidden
422: Invalid input
429: Rate limit exceeded
503: Export verification or limit failure

Rate limit: 20 requests/minute per authenticated identity.

## 6. Automatic Customer Sync / សមកាលកម្មអតិថិជន / 客户自动同步

Proposed payload:

    {
      "customer_id":"HFL9999",
      "customer_name":"Example Customer",
      "customer_code":"HFL9999",
      "status":"active"
    }

HFL creates and updates customers.
YangCheng receives customer information.
YangCheng returns logistics data to HFL.

HFL បង្កើត និងកែប្រែព័ត៌មានអតិថិជន។
YangCheng ទទួលព័ត៌មានអតិថិជន និងផ្ញើទិន្នន័យដឹកជញ្ជូនមក HFL។

HFL 创建及更新客户。
扬城接收客户信息并将物流数据返回 HFL。

## 7. Required From YangCheng / តម្រូវការពីចិន / 扬城需提供

- Customer Create/Update API
- Test Base URL
- Authentication specification
- Request and response formats
- Customer status mapping
- Shipping mark mapping
- Idempotency and retry rules
- Logistics API
- Webhook specification

## 8. Data Security / សុវត្ថិភាពទិន្នន័យ / 数据安全

No passwords, phone numbers, emails or financial data.
មិនផ្ញើលេខសម្ងាត់ លេខទូរស័ព្ទ អ៊ីមែល និងទិន្នន័យហិរញ្ញវត្ថុ។
不传输密码、电话、邮箱及财务数据。

Use synthetic data for testing.
Exchange tokens through a secure channel.

## 9. Current Status / ស្ថានភាពបច្ចុប្បន្ន / 当前状态

Customer Codes API: Implemented
Customer Validation API: Implemented
Backend Tests: 129 passed
Assertions: 344
Live Sync: OFF
Test Environment: Pending
Production Integration: Pending

Automatic HTTP transport, dispatch, retry and delivery ordering
are not implemented yet.

ការផ្ញើទិន្នន័យដោយស្វ័យប្រវត្តិពិតប្រាកដមិនទាន់បញ្ចប់។
实际自动同步功能尚未完成。

All examples are fictional.
