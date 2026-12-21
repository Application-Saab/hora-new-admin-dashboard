// Order type label (as shown in the Order Type dropdown) -> API type id.
// Exported so the Order Details count cards can list every order type (in this order).
export const ORDER_TYPE_IDS = {
  Decoration: 1,
  Photography: 8,
  Chef: 2,
  "Food Delivery": 6,
  "Live Catering": 7,
  Boosters: 9,
};

/**
 * Builds the request body for the ADMIN_ORDER_LIST API (/api/admin/adminOrderList)
 * from the Order Details page filters.
 *
 * Used by both:
 *  - fetchOrders       -> the orders table (+ "Total Orders" count)
 *  - fetchTodayTotals  -> the "Today's Orders" count
 * so the two always send the same filter format.
 *
 * Notes:
 *  - orderId is the displayed id; the API expects (id - 10800).
 *  - orderType is the dropdown label ("Decoration", "Chef", ...); "Custom Product"
 *    sends customProduct: true instead of a type id.
 *  - Any empty filter is sent as "" (or [] for photographyLocation).
 */
export const buildOrderListRequest = ({
  page = 1,
  perPage = 10,
  orderId = "",
  orderStatus = "",
  activeStatus = "",
  orderType = "",
  orderCity = "",
  orderDate = "",
  phoneNo = "",
  createdAt = "",
  driveStatus = "",
  emergencyStatus = "",
  photographyLocation = "",
}) => ({
  page,
  per_page: perPage,
  order_id: orderId.length > 0 ? Math.abs(orderId - 10800) : "",
  order_status:
    Number(orderStatus) === 0 || Number(orderStatus) ? Number(orderStatus) : "",
  status:
    Number(activeStatus) === 0 || Number(activeStatus) === 1
      ? Number(activeStatus)
      : "",
  type: orderType === "Custom Product" ? "" : ORDER_TYPE_IDS[orderType] || "",
  customProduct: orderType === "Custom Product",
  order_locality: orderCity || "",
  order_date: orderDate || "",
  phone_no: phoneNo || "",
  createdAt: createdAt || "",
  driveLinkStatus: driveStatus || "",
  emergencyOrderStatus: emergencyStatus || "",
  photographyLocation: photographyLocation ? [photographyLocation] : [],
});
