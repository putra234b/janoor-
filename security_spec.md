# JANNOR Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Default Deny**: No path outside the explicitly defined collections allows reads or writes.
2. **RBAC Ground Truth**: Privileged roles come strictly from verified owner email (`apcreative1503@gmail.com` with `email_verified == true`) or trusted `/roles/{uid}` documents writable only by Owner. Self-assignment of roles is impossible.
3. **Guest Ordering without PII Leak**: Unauthenticated customers may create `/orders/{orderId}` ONLY with `source == 'online'`, `status == 'pending'`, `paymentStatus == 'unpaid'`, and bounded line items (`size <= 30`), paired atomically (`existsAfter`) with a non-PII `/orderStatus/{orderId}` tracker document. Guests may NEVER read or list `/orders`.
4. **POS Integrity**: Only authenticated staff (`owner`, `admin`, `cashier`) may read/list `/orders`, create `source == 'pos'` transactions, update order progression status, or update table occupancy.
5. **Admin Void Control**: Cashiers may progress active orders and mark them paid, but cancelling or refunding a paid transaction requires `admin` or `owner`.
6. **Temporal & Key Integrity**: All timestamps must equal `request.time`. All creates enforce `hasAll` + `hasOnly`. All updates run `isValid*` before evaluating `affectedKeys().hasOnly(...)`.

## 2. Dirty Dozen Payloads (Must All Return `PERMISSION_DENIED`)
1. **Self-Role Escalation**: Authenticated non-owner writes `/roles/{uid}` with `role: "owner"`.
2. **Unverified Email Spoofing**: Token has `email: "apcreative1503@gmail.com"` and `email_verified: false` attempting `/settings/site` write.
3. **Guest Read PII**: Unauthenticated client attempts `get` or `list` on `/orders`.
4. **Guest Order Status Forgery**: Unauthenticated client creates `/orders/{id}` with `status: "completed"` and `paymentStatus: "paid"`.
5. **Orphan Order Without Status Mirror**: Client creates `/orders/{id}` without batch-creating `/orderStatus/{id}`.
6. **Shadow Field Injection**: Guest or staff creates `/orders/{id}` containing extra field `isFree: true`.
7. **ID Poisoning**: Client writes `/menuItems/` with a 200-character or regex-invalid document ID.
8. **Unbounded Items Array**: Order payload sends 50 line items (`size() > 30`).
9. **Client Timestamp Backdating**: Order creation sends `createdAt` from 2020 instead of `request.time`.
10. **Cashier Settings Tampering**: Authenticated `cashier` updates `/settings/site` or deletes `/menuItems/{id}`.
11. **Cashier Voiding Paid Transaction**: Authenticated `cashier` updates a paid order to `status: "cancelled"`.
12. **Public OrderStatus Scraping**: Unauthenticated client issues `list` query on `/orderStatus`.
