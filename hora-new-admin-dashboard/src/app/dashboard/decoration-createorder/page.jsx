// "use client";
// import React, { useState, useEffect } from "react";
// import Select from "react-select";
// import "react-datepicker/dist/react-datepicker.css";
// import "./createorder.css";
// import Image from "next/image";
// import axios from "axios";
// import {
//   BASE_URL,
//   GET_DECORATION_BY_NAME_PANEL,
//   CONFIRM_ORDER_ENDPOINT,
//   SAVE_LOCATION_ENDPOINT,
//   API_SUCCESS_CODE,
//   ADMIN_USER_LIST,
//   CREATE_WONDERLAND_EVENT,
// } from "../../../utils/apiconstant";
// import { pincodes } from "../../../utils/pincodes.js";
// import SearchWithDropDown from "../../component/SearchWithDropDown";
// import { eventList } from "../../../constants/eventList";
// import { formatDate } from "../../../utils/formateDate";
// import { getPrimaryProductMedia } from "../../../utils/productMediaHelper";
// import ProductMediaPreview from "../../component/ProductMediaPreview";

// const getProductImageUrl = (product) => {
//   const fileName = product?.featured_images?.[0]?.fileName;
//   if (!fileName) return "";
//   return `${BASE_URL}/api/uploads/compressed_webp/${fileName.split(".")[0]}.webp`;
// };

// const AddDecOrder = () => {
//   const [dishName, setDishName] = useState("");
//   const [productprice, setProductPrice] = useState("");
//   const [date, setDate] = useState("");
//   const [selectedEvent, setSelectedEvent] = useState("");
//   const [customerNumber, setCustomerNumber] = useState("");
//   const [address, setAddress] = useState("");
//   const [googleLocation, setGoogleLocation] = useState("");
//   const [timeSlot, setTimeSlot] = useState("");
//   const [city, setCity] = useState("");
//   const [pincode, setPincode] = useState("");
//   const [product, setProduct] = useState(null);
//   const [isContinueClicked, setIsContinueClicked] = useState(false);
//   const [showProductDetails, setShowProductDetails] = useState(false);
//   const [pincodeMessage, setPincodeMessage] = useState("");
//   const [pincodeMessageColor, setPincodeMessageColor] = useState("");
//   const [totalamount, setTotalAmount] = useState("");
//   const [advanceamount, setAdvanceAmount] = useState("");
//   const [balanceamount, setBalanceAmount] = useState("");
//   const [orderTakenBy, setOrderTakenBy] = useState("");
//   const [inclusion, setInclusion] = useState([]);
//   const [products, setProducts] = useState([{ name: "", price: "" }]);
//   const [comment, setComment] = useState("");
//   const [dishNameError, setDishNameError] = useState("");
//   const [formErrors, setFormErrors] = useState({});
//   const [commentFields, setCommentFields] = useState([0]);
//   const [inclusionFields, setInclusionFields] = useState([0]);
//   const [customInclusion, setCustomInclusion] = useState([""]);
//   const [discountAmount, setDiscountAmount] = useState("");
//   const [isDesignUploaded, setIsDesignUploaded] = useState(false);

//   const [loading, setLoading] = useState(false);
//   const [message, setMessage] = useState("");
//   const [messageColor, setMessageColor] = useState("");

//   const [customerId, setCustomerId] = useState(null);
//   const [showPopup, setShowPopup] = useState(false); // For toggling the popup
//   const [newCustomerName, setNewCustomerName] = useState(""); // For name input
//   const [newCustomerPhone, setNewCustomerPhone] = useState("");
//   const [customOrderImage, setCustomOrderImage] = useState(null);
//   const [customOrderImagePreview, setCustomOrderImagePreview] = useState("");
//   const [uploadedDesignName, setUploadedDesignName] = useState("");
//   const [selectedItems, setSelectedItems] = useState({});
//   const [teams, setTeams] = useState([]);

//   const [isOrderCreated, setIsOrderCreated] = useState(false);

//   // Wonderland Event states
//   const [wonderlandevent, setWonderlandEvent] = useState("");
//   const [eventResponse, setEventResponse] = useState({});
//   const [eventFormData, setEventFormData] = useState({
//     userId: "",
//     eventType: "",
//     hostName: "",
//     eventDate: "",
//     eventTime: "",
//     location: "",
//     googleMapLink: "",
//     fromInternational: "NO",
//     orderId: "",
//   });
//   const [productSuggestions, setProductSuggestions] = useState([]);
//   const [showProductDropdown, setShowProductDropdown] = useState(false);
//   const [isProductSelected, setIsProductSelected] = useState(false);

//   const createWonderlandEvent = async (orderId) => {
//     try {
//       const response = await axios.post(
//         `${BASE_URL}${CREATE_WONDERLAND_EVENT}`,
//         {
//           ...eventFormData,
//           orderId,
//         },
//       );
//       if (response.status === 200 || response.status === 201) {
//         setEventResponse(response?.data?.data);
//       }
//     } catch (error) {
//       console.error("Error creating wonderland event:", error);
//       alert("There was an error creating wonderland event.");
//     }
//   };
//   const [addonData, setAddonData] = useState([]);
//   const [addonIds, setAddonIds] = useState([]);

//   const getTeams = async (number = "") => {
//     try {
//       setLoading(true);
//       let url = `${BASE_URL}/api/team/getAll`;
//       if (number) {
//         url += `?number=${encodeURIComponent(number)}`;
//       }
//       const response = await fetch(url);
//       const contentType = response.headers.get("content-type");
//       if (!contentType || !contentType.includes("application/json")) {
//         const text = await response.text();
//         console.error("API returned non-JSON response:", text);
//         throw new Error(
//           "Invalid API response. Please check BASE_URL and API route.",
//         );
//       }

//       const result = await response.json();
//       if (!response.ok) {
//         throw new Error(result.message || "Failed to fetch teams");
//       }
//       setTeams(result.data || []);
//     } catch (error) {
//       console.error("Get team error:", error);
//       alert(error.message);
//     } finally {
//       setLoading(false);
//     }
//   };

//   useEffect(() => {
//     getTeams();
//   }, []);

//   const uploadOrderDesign = async () => {
//     if (!customOrderImage) {
//       alert("Please select an image first");
//       return;
//     }

//     try {
//       setLoading(true);

//       const formData = new FormData();
//       formData.append("file", customOrderImage);

//       const response = await axios.post(
//         `${BASE_URL}/api/decoration_image_upload`,
//         formData,
//       );

//       if (response.data.error) {
//         throw new Error(response.data.message);
//       }

//       setUploadedDesignName(response.data.data);
//       setIsDesignUploaded(true);

//       alert("Order design uploaded successfully!");
//     } catch (error) {
//       console.error("Image upload error:", error);
//       alert(error.message || "Image upload failed");
//     } finally {
//       setLoading(false);
//     }
//   };

//   const toggleItem = (id) => {
//     setSelectedItems((prev) => ({
//       ...prev,
//       [id]: prev[id] ? undefined : { quantity: 1 },
//     }));
//   };

//   const changeQuantity = (id, delta) => {
//     setSelectedItems((prev) => {
//       const qty = prev[id]?.quantity || 1;
//       const newQty = Math.max(1, qty + delta);
//       return {
//         ...prev,
//         [id]: { quantity: newQty },
//       };
//     });
//   };

//   const handleInputChange = (index, field, value) => {
//     const newProducts = [...products];
//     newProducts[index][field] = value;
//     setProducts(newProducts);
//   };

//   const addProduct = () => {
//     setProducts([...products, { name: "", price: "" }]);
//   };

//   const handleComment = (index, value) => {
//     const lines = comment.split("\n");
//     lines[index] = value;
//     setComment(lines.join("\n"));
//   };

//   const addCommentField = () => {
//     setCommentFields([...commentFields, commentFields.length]);
//   };

//   const handleInclusionChange = (index, value) => {
//     setCustomInclusion((prev) => {
//       const updated = [...prev];
//       updated[index] = value;
//       return updated;
//     });
//   };

//   const addInclusionField = () => {
//     setInclusionFields((prev) => [...prev, prev.length]);
//     setCustomInclusion((prev) => [...prev, ""]);
//   };

//   const fetchProducts = async () => {
//     if (!dishName.trim()) {
//       setDishNameError("Please enter product name");
//       return;
//     }

//     try {
//       setLoading(true);
//       setDishNameError("");
//       const url = `${BASE_URL}${GET_DECORATION_BY_NAME_PANEL}${encodeURIComponent(
//         dishName.trim(),
//       )}`;

//       const response = await axios.get(url);
//       const products = response.data?.data || [];
//       setProductSuggestions(products);
//       setShowProductDropdown(products.length > 0);
//       setIsContinueClicked(true);
//       if (products.length === 0) {
//         setDishNameError("No product found");
//       }
//     } catch (error) {
//       console.error("Error fetching products:", error.message);
//       setProductSuggestions([]);
//       setShowProductDropdown(false);
//       setDishNameError("Unable to fetch products");
//     } finally {
//       setLoading(false);
//     }
//   };

//   const handleProductInputChange = (e) => {
//     const value = e.target.value;
//     setDishName(value);
//     setProduct(null);
//     setIsProductSelected(false);
//     setShowProductDetails(false);
//     setIsContinueClicked(false);
//     setProductSuggestions([]);
//     setDishNameError("");

//     setFormErrors((prev) => ({
//       ...prev,
//       dishName: "",
//     }));
//   };

//   const handleProductInputClick = () => {
//     if (isProductSelected) {
//       setShowProductDropdown(true);
//       return;
//     }

//     if (isContinueClicked && productSuggestions.length > 0) {
//       setShowProductDropdown(true);
//     }
//   };

//   useEffect(() => {
//     if (pincode) {
//       if (pincodes.includes(pincode)) {
//         setPincodeMessage("Pincode available");
//         setPincodeMessageColor("green");
//       } else {
//         setPincodeMessage("Pincode not available");
//         setPincodeMessageColor("red");
//       }
//     } else {
//       setPincodeMessage("");
//       setPincodeMessageColor("");
//     }
//   }, [pincode]);

//   const handleCheckCustomer = async (e) => {
//     e.preventDefault();
//     setMessage("");
//     setLoading(true);

//     try {
//       const response = await axios.post(`${BASE_URL}${ADMIN_USER_LIST}`, {
//         phone: customerNumber,
//         per_page: 1,
//         role: "customer",
//       });

//       const users = response?.data?.data?.users || [];

//       if (users.length > 0) {
//         setMessage("Customer exists.");
//         setMessageColor("green");
//         setCustomerId(users[0]);
//       } else {
//         setMessage("Customer does not exist.");
//         setMessageColor("red");
//         setShowPopup(true);
//       }
//     } catch (err) {
//       setMessage("An error occurred while checking the customer.");
//       console.error(err);
//     } finally {
//       setLoading(false);
//     }
//   };

//   const handleAddCustomer = async () => {
//     const requestData = {
//       name: newCustomerName,
//       phone: newCustomerPhone,
//       email: "",
//       role: "customer",
//     };
//     try {
//       const response = await axios.post(
//         `${BASE_URL}/api/admin/user_signup`,
//         requestData,
//       );
//       setCustomerId(response.data.dataToSave);
//       setMessage("Customer successfully added.");
//       window.location.reload();
//       setMessageColor("green");
//       setShowPopup(false);
//     } catch (err) {
//       console.error("Error adding customer:", err);
//       setMessage("Failed to add customer.");
//       setMessageColor("red");
//     }
//   };

//   const saveAddress = async () => {
//     try {
//       const url = BASE_URL + SAVE_LOCATION_ENDPOINT;

//       const address2 = address;
//       const requestDataa = {
//         address1: address2,
//         address2: googleLocation,
//         locality: city,
//         city: city,
//         userId: customerId,
//       };

//       const response = await axios.post(url, requestDataa, {
//         headers: {
//           "Content-Type": "application/json",
//         },
//       });

//       if (response.status === API_SUCCESS_CODE) {
//         return response.data.data._id;
//       } else {
//         console.error("Failed to save address", response.status);
//         return null;
//       }
//     } catch (error) {
//       console.log("Error in saveAddress:", error.message);
//       return null;
//     }
//   };

//   const [lloading, setlLoading] = useState(false);
//   const handleSubmit = async (e, isEmergency = false) => {
//     e.preventDefault();
//     const errors = {};

//     if (!dishName.trim() || !product) {
//       errors.dishName = "Please select a product";
//     }

//     if (!customerNumber.trim() || customerNumber.length !== 10) {
//       errors.customerNumber = "Please enter 10 digit customer number";
//     }

//     if (!orderTakenBy.trim()) {
//       errors.orderTakenBy = "Please select order taken by";
//     }

//     if (!date) {
//       errors.date = "Please select date";
//     }

//     if (!timeSlot) {
//       errors.timeSlot = "Please select time slot";
//     }

//     if (!city) {
//       errors.city = "Please select city";
//     }

//     if (!pincode.trim()) {
//       errors.pincode = "Please enter pincode";
//     }

//     if (!address.trim()) {
//       errors.address = "Please enter address";
//     }

//     if (!totalamount.trim()) {
//       errors.totalamount = "Please enter total amount";
//     }

//     if (Object.keys(errors).length > 0) {
//       setFormErrors(errors);
//       return;
//     }

//     setFormErrors({});
//     setlLoading(true);

//     const add_on = Object.keys(selectedItems)
//       .map((id) => {
//         const item = addonData.find((i) => i._id === id);

//         if (!item) return null;

//         return {
//           ...item,
//           quantity: selectedItems[id]?.quantity || 1,
//           totalPrice: item?.price || 0 * (selectedItems[id]?.quantity || 1),
//         };
//       })
//       .filter(Boolean);

//     const addOnProduct = products
//       .filter((product) => product.name)
//       .map((product) => ({
//         title: product?.name,
//         price: product?.price || 0,
//         totalPrice: product?.price || 0,
//         quantity: 1,
//       }));
//     const combinedAddOns = [...add_on, ...addOnProduct];
//     const formattedDate = date ? formatDate(date) : null;

//     const addressID = await saveAddress();

//     if (!addressID) {
//       console.error("Address ID is missing");
//       return;
//     }

//     const requestData = {
//       add_on: combinedAddOns,
//       phone_no: customerNumber,
//       toId: "",
//       order_time: timeSlot.value,
//       no_of_people: 0,
//       type: 1,
//       fromId: customerId,
//       is_discount: "0",
//       addressId: addressID,
//       order_pincode: pincode,
//       order_date: formattedDate,
//       no_of_burner: 0,
//       order_locality: city,
//       total_amount: totalamount,
//       orderApplianceIds: [],
//       payable_amount: totalamount,
//       advance_amount: advanceamount,
//       is_gst: "0",
//       order_type: true,
//       items: [product._id],
//       decoration_comments: comment,
//       status: isEmergency ? 0 : 1,
//       balance_amount: balanceamount,
//       order_taken_by: orderTakenBy,
//       eventName: selectedEvent,
//       customInclusion: customInclusion.filter((item) => item.trim() !== ""),
//       isPaymentDone: !isEmergency,
//       isEmergencyOrder: isEmergency,
//       order_status: isEmergency ? 7 : 0,
//       customProductImage:
//         product?.name === "Custom Product" ? uploadedDesignName : "",
//     };

//     try {
//       const response = await axios.post(
//         `${BASE_URL}${CONFIRM_ORDER_ENDPOINT}`,
//         requestData,
//       );

//       if (response.status === 200 || response.status === 201) {
//         if (wonderlandevent) {
//           createWonderlandEvent(response.data.data.order_id);
//         }
//       }
//       setIsOrderCreated(true);
//       alert("Order created successfully:", response.data);
//     } catch (error) {
//       console.error("Error creating order:", error);
//       alert("There was an error creating the order. Please try again.");
//     } finally {
//       setlLoading(false);
//     }
//   };

//   const timeSlotOptions = [
//     { value: "7:00 AM - 10:00 AM", label: "7:00 AM - 10:00 AM" },
//     { value: "10:00 AM - 1:00 PM", label: "10:00 AM - 1:00 PM" },
//     { value: "1:00 PM - 4:00 PM", label: "1:00 PM - 4:00 PM" },
//     { value: "4:00 PM - 7:00 PM", label: "4:00 PM - 7:00 PM" },
//     { value: "7:00 PM - 10:00 PM", label: "7:00 PM - 10:00 PM" },
//   ];

//   useEffect(() => {
//     const balance = totalamount - advanceamount;
//     setBalanceAmount(balance);
//   }, [totalamount, advanceamount]);

//   const convertToISO = (date) => {
//     if (!date) return "";
//     return new Date(`${date}T00:00:00.000Z`).toISOString();
//   };

//   useEffect(() => {
//     setEventFormData((prev) => ({
//       ...prev,
//       userId: customerId?._id || "",
//       eventType: selectedEvent || "",
//       hostName: wonderlandevent || "",
//       eventDate: (date && convertToISO(date)) || "",
//       location: address || "",
//       googleMapLink: googleLocation || "",
//     }));
//   }, [customerId, wonderlandevent, date, address, googleLocation]);

//   const proDuctInclusions = (product) => {
//     if (!product.inclusion || product.inclusion.length === 0) {
//       return "No inclusion details available";
//     }

//     const inclusionItems = product.inclusion[0]
//       .replace(/<[^>]*>/g, "")
//       .replace(/&#[^;]*;/g, " ")
//       .split("-")
//       .map((item) => item.trim())
//       .filter((item) => item);

//     return inclusionItems.map((item) => `- ${item}`).join("\n");
//   };

//   const copyOrderSummary = () => {
//     let addons = "";
//     // copyOrderSummary ke andar:
//     const resolvedMedia = getPrimaryProductMedia(product, uploadedDesignName);
//     const finalMediaUrl = resolvedMedia.url
//       ? encodeURI(resolvedMedia.url)
//       : "N/A";
//     const mediaLabel = resolvedMedia.isVideo
//       ? "Product Video URL"
//       : "Product Image URL";

//     // Template string me:
//     // ${mediaLabel}: ${finalMediaUrl}
//     const inclusionSummary = proDuctInclusions(product);

//     const selectedAddonItems = Object.keys(selectedItems || {})
//       .map((id) => {
//         const item = addonData?.find(
//           (addon) => String(addon._id) === String(id),
//         );

//         if (!item) return null;

//         const quantity = selectedItems[id]?.quantity || 1;
//         const price = Number(item.price) || 0;
//         const totalPrice = price * quantity;

//         return {
//           title: item.title,
//           price,
//           quantity,
//           totalPrice,
//         };
//       })
//       .filter(Boolean);

//     selectedAddonItems.forEach((item, index) => {
//       addons += `\n  ${index + 1}. ${item.title}: ₹${item.price} × ${item.quantity} = ₹${item.totalPrice}`;
//     });

//     const manualAddons = products?.filter((item) => item.name?.trim()) || [];

//     manualAddons.forEach((item, index) => {
//       const addonIndex = selectedAddonItems.length + index + 1;
//       addons += `\n  ${addonIndex}. ${item.name}: ₹${Number(item.price) || 0}`;
//     });

//     if (!addons) {
//       addons = "\n  None";
//     }

//     const customInclusionSummary =
//       customInclusion
//         ?.filter((item) => item.trim() !== "")
//         .map((item, index) => `  ${index + 1}. ${item}`)
//         .join("\n") || "";

//     let inclusionText = "";

//     if (inclusionSummary) {
//       inclusionText += `\n*Inclusions*:\n${inclusionSummary}\n`;
//     }

//     if (customInclusionSummary) {
//       inclusionText += `\n*Inclusions*:\n${customInclusionSummary}\n`;
//     }

//     const orderSummary = `
//   *Decoration Order Details*
  
//   Date: ${date}
//   Time Slot: ${timeSlot?.label || ""}
//   Contact Number: ${customerNumber}
//   Address: ${address}
//   Google Map Location: ${googleLocation}
  
//   Total Amount: ₹${totalamount || "N/A"}
//   Advance Amount: ₹${advanceamount || "N/A"}
//   Balance Amount: ₹${balanceamount || "N/A"}
  
//   Product site Url :${product?.productUrl || "N/A"}
//   *Product Name*: ${dishName}
//   Product Image URL: ${product?.name === "Custom Product" && uploadedDesignName ? encodeURI(`${BASE_URL}/api/uploads/compressed_webp/${uploadedDesignName}`) : encodeURI(getProductImageUrl(product)) || "N/A"}
  
//   *Add-On Items*:
//   ${addons}
  
// ${inclusionText}
  
//   Comment: ${comment}
//   Order Taken By: ${orderTakenBy}
//     `;

//     navigator.clipboard.writeText(orderSummary.trim());
//     alert("Order summary copied!");
//   };

//   useEffect(() => {
//     if (!addonIds || addonIds.length === 0) return;

//     const getAddons = async () => {
//       try {
//         const query = new URLSearchParams();
//         addonIds.forEach((id) => {
//           if (id) query.append("ids", id);
//         });

//         if ([...query].length === 0) return;

//         const url = `${BASE_URL}/api/addon/get?${query.toString()}`;
//         const response = await fetch(url);
//         const data = await response.json();

//         if (!response.ok || data.error) {
//           throw new Error(data.message || "Failed to fetch addons");
//         }

//         setAddonData(data.data || []);
//       } catch (error) {
//         console.error("Error fetching addons:", error);
//       }
//     };

//     getAddons();
//   }, [addonIds]);

//   return (
//     <div style={{ display: "flex", gap: "10px" }}>
//       <div className="createDecor-container">
//         <h2 className="createOrder pageHeading">Create Decoration Order</h2>
//         <form className="orderCreation form" onSubmit={handleSubmit}>
//           {/* product check */}
//           <div className="top-product-details">
//             <div>
//               <div className="product-search-wrapper">
//                 <label htmlFor="dishName">Product Name *</label>

//                 <input
//                   type="text"
//                   id="dishName"
//                   className="product-input"
//                   value={dishName}
//                   onChange={handleProductInputChange}
//                   onClick={handleProductInputClick}
//                   placeholder="Product Name"
//                   required
//                 />

//                 {/* Continue button */}
//                 <span style={{ marginLeft: "10px" }}>
//                   {!isProductSelected && (
//                     <button
//                       type="button"
//                       className="orderCheck-btn"
//                       onClick={fetchProducts}
//                       disabled={loading || !dishName.trim()}
//                       style={{ marginTop: "10px" }}
//                     >
//                       {loading ? "Searching..." : "Continue"}
//                     </button>
//                   )}
//                 </span>

//                 {dishNameError && (
//                   <p style={{ color: "red", marginTop: "5px" }}>
//                     {dishNameError}
//                   </p>
//                 )}

//                 {/* Product Dropdown */}
//                 {showProductDropdown && productSuggestions.length > 0 && (
//                   <div className="product-suggestions-dropdown">
//                     {productSuggestions.map((item) => (
//                       <div
//                         key={item._id}
//                         className="product-suggestion-item"
//                         onMouseDown={(e) => {
//                           e.preventDefault();

//                           setDishName(item.name);
//                           setProduct(item);
//                           setCustomOrderImage(null);
//                           setCustomOrderImagePreview("");
//                           setAddonIds(item.addons || []);
//                           setProductPrice(item.price);
//                           setInclusion(item.inclusion || []);

//                           setShowProductDetails(true);
//                           setShowProductDropdown(false);
//                           setDishNameError("");
//                           setIsProductSelected(true);
//                           setIsContinueClicked(true);
//                         }}
//                       >
//                         {/* Product Image */}
//                         <div className="product-suggestion-image-wrapper">
//                           <ProductMediaPreview
//                             product={item}
//                             alt={item.name || "Product"}
//                             className="product-suggestion-image"
//                             hideOnError
//                           />
//                         </div>

//                         {/* Product Details */}
//                         <div className="product-suggestion-details">
//                           <div className="product-suggestion-name">
//                             {item.name}
//                           </div>

//                           {item.price !== undefined && item.price !== null && (
//                             <div className="product-suggestion-price">
//                               ₹{item.price}
//                             </div>
//                           )}
//                         </div>
//                       </div>
//                     ))}
//                   </div>
//                 )}
//               </div>

//               {showProductDetails && product && (
//                 <>
//                   <div style={{ display: "flex", gap: "10px" }}>
//                     <div>
//                       <label htmlFor="customerNumber">Customer Number*</label>
//                       <input
//                         type="text"
//                         id="customerNumber"
//                         className="number-input"
//                         value={customerNumber}
//                         onInput={(e) => {
//                           const value = e.target.value.replace(/\D/g, "");
//                           setCustomerNumber(value);

//                           setFormErrors((prev) => ({
//                             ...prev,
//                             customerNumber: "",
//                           }));
//                         }}
//                         placeholder="Customer Number"
//                         required
//                         maxLength={10}
//                         pattern="\d{10}"
//                         inputMode="numeric"
//                       />
//                       {formErrors.customerNumber && (
//                         <p style={{ color: "red", marginTop: "5px" }}>
//                           {formErrors.customerNumber}
//                         </p>
//                       )}
//                     </div>

//                     <div>
//                       <label htmlFor="orderTakenBy">Order Taken By*</label>
//                       <SearchWithDropDown
//                         options={teams?.map((team) => team.name) || []}
//                         selectedValue={orderTakenBy}
//                         onChange={(value) => {
//                           setOrderTakenBy(value);

//                           setFormErrors((prev) => ({
//                             ...prev,
//                             orderTakenBy: "",
//                           }));
//                         }}
//                         placeholder="Search Team..."
//                       />
//                       {formErrors.orderTakenBy && (
//                         <p style={{ color: "red", marginTop: "5px" }}>
//                           {formErrors.orderTakenBy}
//                         </p>
//                       )}
//                     </div>
//                   </div>
//                   <div>
//                     {message !== "Customer exists." ? (
//                       <div>
//                         <button
//                           className="orderCheck-btn"
//                           onClick={handleCheckCustomer}
//                           disabled={loading || customerNumber.length !== 10}
//                         >
//                           {loading ? "Checking..." : "Check Customer"}
//                         </button>
//                         {<p style={{ color: messageColor }}>{message}</p>}
//                       </div>
//                     ) : (
//                       <div></div>
//                     )}
//                   </div>
//                   {message == "Customer exists." && (
//                     <div
//                       style={{
//                         display: "flex",
//                         alignItems: "center",
//                         gap: "10px",
//                       }}
//                     >
//                       <div>
//                         <label htmlFor="date">Date *</label>
//                         <input
//                           type="date"
//                           id="date"
//                           value={date}
//                           onChange={(e) => {
//                             setDate(e.target.value);

//                             setFormErrors((prev) => ({
//                               ...prev,
//                               date: "",
//                             }));
//                           }}
//                           required
//                         />
//                         {formErrors.date && (
//                           <p style={{ color: "red", marginTop: "5px" }}>
//                             {formErrors.date}
//                           </p>
//                         )}
//                       </div>

//                       <div>
//                         <label
//                           htmlFor="timeSlot"
//                           style={{
//                             display: "block",
//                             marginBottom: "10px",
//                           }}
//                         >
//                           Time Slot*
//                         </label>
//                         <Select
//                           options={timeSlotOptions}
//                           value={timeSlot}
//                           onChange={(selectedOption) => {
//                             setTimeSlot(selectedOption);

//                             setFormErrors((prev) => ({
//                               ...prev,
//                               timeSlot: "",
//                             }));
//                           }}
//                           placeholder="Select Time Slot"
//                           required
//                         />
//                         {formErrors.timeSlot && (
//                           <p style={{ color: "red", marginTop: "5px" }}>
//                             {formErrors.timeSlot}
//                           </p>
//                         )}
//                       </div>
//                     </div>
//                   )}
//                 </>
//               )}
//             </div>
//             {showProductDetails && (
//               <div className="product-image">
//                 <div>
//                   <ProductMediaPreview
//                     product={product}
//                     customImageFileName={uploadedDesignName}
//                     alt="Product"
//                     style={{
//                       width: "200px",
//                       height: "200px",
//                       objectFit: "cover",
//                       borderRadius: "6px",
//                     }}
//                     hideOnError
//                   />
//                 </div>
//                 <div style={{ fontSize: "18px" }}>₹ {productprice}</div>
//               </div>
//             )}
//           </div>

//           {message === "Customer exists." && (
//             <div
//               className="ProductInclusions"
//               style={{
//                 border: "1px solid #ccc",
//                 marginTop: "10px",
//                 padding: "10px",
//                 borderRadius: "6px",
//               }}
//             >
//               <label>Product Inclusions:</label>
//               {inclusion?.length > 0 ? (
//                 <div
//                   style={{ marginTop: "8px" }}
//                   dangerouslySetInnerHTML={{
//                     __html: inclusion.join(""),
//                   }}
//                 />
//               ) : (
//                 <div style={{ marginTop: "8px" }}>No inclusions available</div>
//               )}
//               {customInclusion?.some((item) => item.trim() !== "") && (
//                 <div style={{ marginTop: "15px" }}>
//                   <ul style={{ paddingLeft: "22px" }}>
//                     {customInclusion
//                       .filter((item) => item.trim() !== "")
//                       .map((item, index) => (
//                         <li key={index} style={{ marginBottom: "5px" }}>
//                           {item}
//                         </li>
//                       ))}
//                   </ul>
//                 </div>
//               )}
//             </div>
//           )}

//           <div>
//             {product?.name === "Custom Product" && (
//               <div className="order-design-upload">
//                 <label className="order-design-label">
//                   Upload Order Design <span>(Optional)</span>
//                 </label>

//                 <label className="order-design-dropzone">
//                   <input
//                     type="file"
//                     accept="image/*"
//                     onChange={(e) => {
//                       const file = e.target.files[0];

//                       if (file) {
//                         setCustomOrderImage(file);
//                         setIsDesignUploaded(false);
//                         setCustomOrderImagePreview(URL.createObjectURL(file));
//                       }
//                     }}
//                   />

//                   {customOrderImagePreview ? (
//                     <div className="selected-design">
//                       <img
//                         src={customOrderImagePreview}
//                         alt="Selected Design"
//                       />

//                       <button
//                         type="button"
//                         className="remove-design-btn"
//                         onClick={(e) => {
//                           e.preventDefault();
//                           e.stopPropagation();

//                           setCustomOrderImage(null);
//                           setCustomOrderImagePreview("");
//                           setUploadedDesignName("");
//                           setIsDesignUploaded(false);
//                         }}
//                         title="Remove image"
//                       >
//                         ×
//                       </button>

//                       <div className="selected-design-info">
//                         <span className="selected-design-name">
//                           {customOrderImage?.name}
//                         </span>
//                         <span className="change-image-text">
//                           Click to change image
//                         </span>
//                       </div>
//                     </div>
//                   ) : (
//                     <>
//                       <span className="upload-icon">
//                         <i className="fa fa-cloud-upload" />
//                       </span>
//                       <span className="upload-text">Choose an image</span>
//                     </>
//                   )}
//                 </label>
//                 <div>
//                   {customOrderImage && (
//                     <button
//                       type="button"
//                       className="order-design-submit"
//                       onClick={uploadOrderDesign}
//                       disabled={loading}
//                     >
//                       {loading ? "Uploading..." : "Submit Design"}
//                     </button>
//                   )}
//                   {product?.name === "Custom Product" &&
//                     customOrderImagePreview &&
//                     !isDesignUploaded &&
//                     !loading && (
//                       <p
//                         style={{
//                           color: "red",
//                           marginTop: "5px",
//                           fontSize: "13px",
//                         }}
//                       >
//                         Please submit the design image before creating the
//                         order.
//                       </p>
//                     )}
//                 </div>
//               </div>
//             )}
//           </div>
//           {message === "Customer exists." && (
//             <div className="amount-box">
//               <div className="city-box" style={{ flex: 1 }}>
//                 <label htmlFor="city">City *</label>
//                 <select
//                   id="city"
//                   value={city}
//                   onChange={(e) => {
//                     setCity(e.target.value);

//                     setFormErrors((prev) => ({
//                       ...prev,
//                       city: "",
//                     }));
//                   }}
//                   required
//                   style={{
//                     width: "100%",
//                     padding: "10px",
//                     borderRadius: "5px",
//                     fontSize: "16px",
//                     transition: "border-color 0.3s",
//                   }}
//                 >
//                   <option value="" style={{ color: "#aaa" }}>
//                     Select City
//                   </option>
//                   <option value="Bangalore">Bangalore</option>
//                   <option value="Delhi">Delhi</option>
//                   <option value="Mumbai">Mumbai</option>
//                   <option value="Hyderabad">Hyderabad</option>
//                 </select>
//                 {formErrors.city && (
//                   <p style={{ color: "red", marginTop: "5px" }}>
//                     {formErrors.city}
//                   </p>
//                 )}
//               </div>
//               <div className="pincode-box" style={{ flex: 1 }}>
//                 <label htmlFor="pincode">Pincode *</label>
//                 <input
//                   type="text"
//                   id="pincode"
//                   value={pincode}
//                   style={{
//                     padding: "11px",
//                     borderRadius: "5px",
//                     fontSize: "16px",
//                     marginTop: "0px",
//                     width: "100%",
//                     boxSizing: "border-box",
//                   }}
//                   onChange={(e) => {
//                     setPincode(e.target.value);

//                     setFormErrors((prev) => ({
//                       ...prev,
//                       pincode: "",
//                     }));
//                   }}
//                 />

//                 {formErrors.pincode && (
//                   <p style={{ color: "red", marginTop: "5px" }}>
//                     {formErrors.pincode}
//                   </p>
//                 )}
//                 <p
//                   style={{
//                     fontWeight: "bold",
//                     marginTop: "5px",
//                     marginBottom: "5px",
//                     fontSize: "15px",
//                     color: pincodeMessageColor,
//                   }}
//                 >
//                   {pincodeMessage}
//                 </p>
//               </div>
//             </div>
//           )}

//           {/* order details ==========================.Customer does not exist */}
//           {message === "Customer exists." ? (
//             <div className="orderDeatils">
//               <div className="amount-box">
//                 <div className="address-box">
//                   <label htmlFor="address">Address*</label>
//                   <textarea
//                     type="text"
//                     id="address"
//                     value={address}
//                     onChange={(e) => {
//                       setAddress(e.target.value);

//                       setFormErrors((prev) => ({
//                         ...prev,
//                         address: "",
//                       }));
//                     }}
//                     placeholder="Address"
//                     required
//                   />
//                   {formErrors.address && (
//                     <p style={{ color: "red", marginTop: "5px" }}>
//                       {formErrors.address}
//                     </p>
//                   )}
//                 </div>
//                 <div className="googleLocation-box">
//                   <label htmlFor="googleLocation">Google Location</label>
//                   <textarea
//                     type="text"
//                     id="googleLocation"
//                     value={googleLocation}
//                     onChange={(e) => setGoogleLocation(e.target.value)}
//                     placeholder="googleLocation"
//                   />
//                 </div>
//               </div>
//               <div className="">
//                 <label htmlFor="addOn">Add On</label>

//                 <div className="addon-form">
//                   {products.map((product, index) => (
//                     <div className="addon-row" key={index}>
//                       <input
//                         type="text"
//                         className="addon-input name-input"
//                         placeholder="Name"
//                         value={product.name}
//                         onChange={(e) =>
//                           handleInputChange(index, "name", e.target.value)
//                         }
//                       />
//                       <input
//                         type="number"
//                         className="addon-input price-input"
//                         placeholder="Price"
//                         value={product.price}
//                         onChange={(e) =>
//                           handleInputChange(index, "price", e.target.value)
//                         }
//                       />
//                       <button
//                         type="button"
//                         className="add-new-btn"
//                         onClick={addProduct}
//                       >
//                         Add
//                       </button>
//                     </div>
//                   ))}
//                 </div>
//               </div>
//               <div className="addon-heading">Select Addon Products</div>

//               <div className="dropdown-container">
//                 <div className="addon-menu">
//                   <div className="addon-grid">
//                     {addonData &&
//                       addonData.map((item) => {
//                         const selected = selectedItems[item._id];

//                         return (
//                           <div className="item-row" key={item._id}>
//                             <div className="left-section">
//                               <input
//                                 type="checkbox"
//                                 checked={!!selected}
//                                 onChange={() => toggleItem(item._id)}
//                                 onClick={(e) => e.stopPropagation()}
//                               />

//                               <div
//                                 className="addon-product-clickable"
//                                 onClick={() => toggleItem(item._id)}
//                               >
//                                 <img
//                                   src={`${BASE_URL}/api/uploads/compressed_webp/${item.image}`}
//                                   alt={item.title}
//                                   className="addon-product-image"
//                                 />

//                                 <div className="addon-product-info">
//                                   <div className="item-title">{item.title}</div>

//                                   <div className="item-price">
//                                     ₹{item.price}
//                                   </div>
//                                 </div>
//                               </div>
//                             </div>

//                             {/* QUANTITY SECTION */}
//                             {selected && (
//                               <div className="right-section">
//                                 <button
//                                   type="button"
//                                   onClick={() => changeQuantity(item._id, -1)}
//                                   className="qty-btn"
//                                 >
//                                   −
//                                 </button>

//                                 <span className="qty">{selected.quantity}</span>

//                                 <button
//                                   type="button"
//                                   onClick={() => changeQuantity(item._id, 1)}
//                                   className="qty-btn"
//                                 >
//                                   +
//                                 </button>

//                                 <div className="total-price">
//                                   ₹{item.price * selected.quantity}
//                                 </div>
//                               </div>
//                             )}
//                           </div>
//                         );
//                       })}
//                   </div>
//                 </div>
//               </div>

//               <div className="amount-box">
//                 <div>
//                   <label htmlFor="totalamount">Total Amount*</label>
//                   <input
//                     type="text"
//                     id="totalamount"
//                     value={totalamount}
//                     onChange={(e) => {
//                       setTotalAmount(e.target.value);

//                       setFormErrors((prev) => ({
//                         ...prev,
//                         totalamount: "",
//                       }));
//                     }}
//                     placeholder="Total Amount"
//                     required
//                   />
//                   {formErrors.totalamount && (
//                     <p style={{ color: "red", marginTop: "5px" }}>
//                       {formErrors.totalamount}
//                     </p>
//                   )}
//                 </div>
//                 <div>
//                   <label htmlFor="discountamount">Discount Amount</label>
//                   <input
//                     type="text"
//                     id="discountamount"
//                     value={discountAmount}
//                     onChange={(e) => setDiscountAmount(e.target.value)}
//                     placeholder="Discount Amount"
//                     required
//                   />
//                 </div>
//                 <div>
//                   <label htmlFor="advanceamount">Advance Amount</label>
//                   <input
//                     type="text"
//                     id="advanceamount"
//                     value={advanceamount}
//                     onChange={(e) => setAdvanceAmount(e.target.value)}
//                     placeholder="Advance Amount"
//                   />
//                 </div>
//                 <div>
//                   <label htmlFor="balanceamount">Balance Amount</label>
//                   <input
//                     type="text"
//                     id="balanceamount"
//                     value={balanceamount}
//                     placeholder="Balance Amount"
//                     disabled
//                   />
//                 </div>
//               </div>

//               <div className="amount-box">
//                 <div>
//                   <label htmlFor="wonderlandevent">Wonderland Occasion</label>
//                   <input
//                     type="text"
//                     id="wonderlandevent"
//                     value={wonderlandevent}
//                     onChange={(e) => setWonderlandEvent(e.target.value)}
//                     placeholder="Wonderland Occasion"
//                   />
//                 </div>
//                 <div className="event-box" style={{ flex: 1 }}>
//                   <label htmlFor="pincode">Add Event</label>
//                   <SearchWithDropDown
//                     options={eventList}
//                     selectedValue={selectedEvent}
//                     onChange={(val) => setSelectedEvent(val)}
//                     placeholder="Search event..."
//                   />
//                 </div>
//               </div>
//               <div className="checkoutInputType border-1 rounded-4 ">
//                 <h4 className="comments-heading">
//                   Share your comments (if any)
//                 </h4>
//                 <div className="addon-form">
//                   {commentFields.map((field, index) => (
//                     <div key={index} className="comment-container">
//                       <input
//                         style={{ marginBottom: "8px" }}
//                         className="comment-input"
//                         value={comment.split("\n")[index] || ""}
//                         onChange={(e) => handleComment(index, e.target.value)}
//                         cols={90}
//                         rows={4}
//                         placeholder="Enter your comment."
//                       />

//                       <button
//                         style={{ marginBottom: "8px" }}
//                         type="button"
//                         className="add-new-btn"
//                         onClick={addCommentField}
//                       >
//                         Add New
//                       </button>
//                     </div>
//                   ))}
//                 </div>
//               </div>
//               {product?.name === "Custom Product" && (
//                 <div className="checkoutInputType border-1 rounded-4">
//                   <h4 className="comments-heading">Add Inclusion</h4>
//                   <div className="addon-form">
//                     {inclusionFields.map((field, index) => (
//                       <div key={index} className="comment-container">
//                         <input
//                           style={{ marginBottom: "8px" }}
//                           className="comment-input"
//                           value={customInclusion[index] || ""}
//                           onChange={(e) =>
//                             handleInclusionChange(index, e.target.value)
//                           }
//                           placeholder="Enter your inclusion."
//                         />

//                         <button
//                           style={{ marginBottom: "8px" }}
//                           type="button"
//                           className="add-new-btn"
//                           onClick={addInclusionField}
//                         >
//                           Add New
//                         </button>
//                       </div>
//                     ))}
//                   </div>
//                 </div>
//               )}

//               <div className="createOrderBtn-container">
//                 <div style={{ flex: "1" }}>
//                   {!isOrderCreated && (
//                     <button
//                       className="createOrder-btn"
//                       type="button"
//                       onClick={handleSubmit}
//                       disabled={
//                         lloading ||
//                         loading ||
//                         (product?.name === "Custom Product" &&
//                           customOrderImagePreview &&
//                           !isDesignUploaded)
//                       }
//                     >
//                       {lloading ? "Creating Order..." : "Create Order"}
//                     </button>
//                   )}
//                 </div>
//                 <div style={{ flex: "1" }}>
//                   {!isOrderCreated && (
//                     <button
//                       className="createOrder-btn"
//                       type="button"
//                       onClick={(e) => {
//                         handleSubmit(e, true);
//                       }}
//                       disabled={
//                         lloading ||
//                         loading ||
//                         (product?.name === "Custom Product" &&
//                           customOrderImagePreview &&
//                           !isDesignUploaded)
//                       }
//                     >
//                       {lloading
//                         ? "Creating Emergency Order..."
//                         : "Create Emergency Order"}
//                     </button>
//                   )}
//                 </div>
//               </div>
//             </div>
//           ) : (
//             <>
//               {" "}
//               {lloading && <div className="loader">Loading...</div>}
//               {showPopup && (
//                 <div className="popup">
//                   <h2>Add New Customer</h2>
//                   <label>
//                     Name:
//                     <input
//                       type="text"
//                       value={newCustomerName}
//                       onChange={(e) => setNewCustomerName(e.target.value)}
//                     />
//                   </label>
//                   <br />
//                   <label>
//                     Phone:
//                     <input
//                       type="text"
//                       id="customerNumber"
//                       value={newCustomerPhone}
//                       onInput={(e) =>
//                         setNewCustomerPhone(e.target.value.replace(/\D/g, ""))
//                       }
//                       placeholder="Customer Number"
//                       required
//                       maxLength={10}
//                       pattern="\d{10}"
//                       inputMode="numeric"
//                     />
//                   </label>
//                   <br />
//                   <button onClick={handleAddCustomer}>Add Customer</button>
//                   <button onClick={() => setShowPopup(false)}>Cancel</button>
//                 </div>
//               )}
//             </>
//           )}
//         </form>
//         {eventResponse?._id && (
//           <p
//             className="message"
//             style={{
//               color: messageColor,
//               textAlign: "center",
//               marginTop: "15px",
//             }}
//           >
//             Invite Link Admin :{" "}
//             <a
//               target="_blank"
//               href={`https://horaservices.com/wonderland/invite?eventid=${eventResponse?._id}&frompanel=true`}
//             >{`https://horaservices.com/wonderland/invite?eventid=${eventResponse?._id}&frompanel=true`}</a>
//           </p>
//         )}
//         {eventResponse?._id && (
//           <p
//             className="message"
//             style={{
//               color: messageColor,
//               textAlign: "center",
//               marginTop: "15px",
//             }}
//           >
//             Invite Link To Share :{" "}
//             <a
//               target="_blank"
//               href={`https://horaservices.com/wonderland/invite?eventid=${eventResponse?._id}`}
//             >{`https://horaservices.com/wonderland/invite?eventid=${eventResponse?._id}`}</a>
//           </p>
//         )}
//       </div>
//       {product && (
//         <div className="createDecor-container order-summary-container">
//           <div className="summary-header">
//             <h2 className="createOrder pageHeading">Order Summary</h2>
//           </div>

//           {/* Product */}
//           <div className="summary-product">
//             <div style={{ marginBottom: "8px" }}>
//               Product URL:{" "}
//               <a
//                 href={product?.productUrl || "#"}
//                 target="_blank"
//                 rel="noopener noreferrer"
//               >
//                 {product?.productUrl || "N/A"}
//               </a>
//             </div>

//             {(() => {
//               const resolvedMedia = getPrimaryProductMedia(
//                 product,
//                 uploadedDesignName,
//               );
//               const encodedUrl = resolvedMedia.url
//                 ? encodeURI(resolvedMedia.url)
//                 : "";

//               return (
//                 <div style={{ marginBottom: "8px" }}>
//                   {resolvedMedia.isVideo
//                     ? "Product Video Url: "
//                     : "Product Image Url: "}
//                   <a
//                     href={encodedUrl || "#"}
//                     target="_blank"
//                     rel="noopener noreferrer"
//                   >
//                     {encodedUrl || "N/A"}
//                   </a>
//                 </div>
//               );
//             })()}
//             <div>
//               <div> Product Name: {product?.name || ""}</div>
//               <div> Product Price: ₹{product?.price || 0}</div>
//             </div>
//           </div>

//           <div className="summary-divider" />

//           {/* Customer Details */}
//           <div className="summary-section">
//             <h4>Customer Details: </h4>

//             <div className="summary-row">
//               <span>Contact Number: </span>
//               <span>{customerNumber || "—"}</span>
//             </div>

//             <div className="summary-row">
//               <span>Order Taken By: </span>
//               <span>{orderTakenBy || "—"}</span>
//             </div>
//           </div>

//           {/* Event Details */}
//           <div className="summary-section">
//             <h4>Event Details : </h4>

//             <div className="summary-row">
//               <span>Event Name : </span>
//               <span>{wonderlandevent || selectedEvent || "—"}</span>
//             </div>

//             <div className="summary-row">
//               <span>City : </span>
//               <span>{city || "—"}</span>
//             </div>

//             <div className="summary-row">
//               <span>Pincode : </span>
//               <span>{pincode || "—"}</span>
//             </div>

//             <div className="summary-row">
//               <span>Date : </span>
//               <span>{date || "—"}</span>
//             </div>

//             <div className="summary-row">
//               <span>Time Slot : </span>
//               <span>{timeSlot?.label || "—"}</span>
//             </div>

//             <div className="summary-row summary-column">
//               <span>Address : </span>
//               <span>{address || "—"}</span>
//             </div>

//             <div className="summary-row summary-column">
//               <span>Google Location : </span>
//               <span>{googleLocation || "—"}</span>
//             </div>
//           </div>

//           {/* Selected Addons */}
//           {(Object.keys(selectedItems || {}).length > 0 ||
//             products?.some((item) => item.name)) && (
//             <div className="summary-section">
//               <h4>Add-ons :</h4>

//               <ul style={{ margin: 0, paddingLeft: "20px" }}>
//                 {Object.keys(selectedItems || {}).map((id) => {
//                   const item = addonData?.find(
//                     (i) => String(i._id) === String(id),
//                   );

//                   if (!item) return null;

//                   const quantity = selectedItems[id]?.quantity || 1;
//                   return (
//                     <li key={`selected-${id}`} style={{ marginBottom: "8px" }}>
//                       <div>
//                         <span>{item.title}</span>
//                       </div>

//                       <small>
//                         ₹{item.price} × {quantity} = ₹{item.price * quantity}
//                       </small>
//                     </li>
//                   );
//                 })}

//                 {/* Manually Added Add-ons */}
//                 {products
//                   ?.filter((item) => item.name)
//                   .map((item, index) => (
//                     <li key={`manual-${index}`} style={{ marginBottom: "8px" }}>
//                       <div>
//                         <span>{item.name}</span>
//                       </div>

//                       <small>
//                         ₹{item.price || 0} × 1 = ₹{item.price || 0}
//                       </small>
//                     </li>
//                   ))}
//               </ul>
//             </div>
//           )}

//           {/* Inclusions */}
//           {product?.inclusion?.length > 0 && (
//             <div className="summary-section">
//               <h4>Inclusions :</h4>

//               <div className="summary-inclusions">
//                 {product.inclusion.map((item, index) => (
//                   <div
//                     key={index}
//                     dangerouslySetInnerHTML={{
//                       __html: item,
//                     }}
//                   />
//                 ))}
//                 {customInclusion
//                   ?.filter((item) => item.trim() !== "")
//                   .map((item, index) => (
//                     <div
//                       key={`custom-inclusion-${index}`}
//                       style={{
//                         marginTop: "6px",
//                       }}
//                     >
//                       • {item}
//                     </div>
//                   ))}
//               </div>
//             </div>
//           )}

//           {/* Comment */}
//           {comment && (
//             <div className="summary-section">
//               <h4>Comments :</h4>

//               <ul style={{ margin: 0, paddingLeft: "22px" }}>
//                 {comment
//                   .split("\n")
//                   .filter((item) => item.trim())
//                   .map((item, index) => (
//                     <li key={index} style={{ marginBottom: "6px" }}>
//                       {item}
//                     </li>
//                   ))}
//               </ul>
//             </div>
//           )}

//           {/* Amount Summary */}
//           <div className="summary-amount">
//             <h4>Amount Details</h4>

//             <div className="amount-summary-row">
//               <span>Total Amount :</span>
//               <span>₹{totalamount || 0}</span>
//             </div>

//             <div className="amount-summary-row">
//               <span>Advance Amount :</span>
//               <span>₹{advanceamount || 0}</span>
//             </div>

//             <div className="amount-summary-row balance-row">
//               <span>Balance Amount :</span>
//               <span>₹{balanceamount || 0}</span>
//             </div>

//             {message === "Customer exists." && (
//               <button onClick={copyOrderSummary} style={style.buttonPrimary}>
//                 Copy Order Summary(For Customer)
//               </button>
//             )}
//           </div>
//         </div>
//       )}
//     </div>
//   );
// };

// const style = {
//   buttonPrimary: {
//     padding: "10px 20px",
//     backgroundColor: "#9252AA",
//     color: "#fff",
//     border: "none",
//     borderRadius: "5px",
//     cursor: "pointer",
//     marginTop: "10px",
//     width: "100%",
//   },
// };

// export default AddDecOrder;
























"use client";
import React, { useState, useEffect, useMemo } from "react";
import Select from "react-select";
import "react-datepicker/dist/react-datepicker.css";
import "./createorder.css";
import axios from "axios";
import {
  BASE_URL,
  GET_DECORATION_BY_NAME_PANEL,
  GET_MATERIAL_FILTER_DATA,
  CONFIRM_ORDER_ENDPOINT,
  SAVE_LOCATION_ENDPOINT,
  API_SUCCESS_CODE,
  ADMIN_USER_LIST,
  CREATE_WONDERLAND_EVENT,
} from "../../../utils/apiconstant";
import { pincodes } from "../../../utils/pincodes.js";
import SearchWithDropDown from "../../component/SearchWithDropDown";
import { eventList } from "../../../constants/eventList";
import { formatDate } from "../../../utils/formateDate";
import { getPrimaryProductMedia } from "../../../utils/productMediaHelper";
import ProductMediaPreview from "../../component/ProductMediaPreview";

const getProductImageUrl = (product) => {
  const fileName = product?.featured_images?.[0]?.fileName;
  if (!fileName) return "";
  return `${BASE_URL}/api/uploads/compressed_webp/${fileName.split(".")[0]}.webp`;
};

const formatComboLabel = (specs, type, material) => {
  return [specs, type, material].filter(Boolean).join(", ");
};

const extractNumber = (value) => {
  return parseFloat(String(value || "").replace(/[^\d.]/g, "")) || 0;
};

const buildInclusionLineText = (item) => {
  let text = `${item.specs || "-"} ${item.type || "-"} ${item.material || "-"}`;
  if (item.rentedConsumable === "Rented") {
    text += ` ${item.moq || "-"}`;
  } else if (item.rentedConsumable === "Consumable") {
    text += ` ${item.customQuantity || item.moq || 1}`;
  }
  return text.trim();
};

const getCalculatedItemPrice = (matchedRow, rentedConsumable, customQuantity) => {
  if (!matchedRow) return 0;
  const vendorPrice = parseFloat(matchedRow.vendorMaterialPrice) || 0;
  if (rentedConsumable === "Consumable") {
    const qty = parseFloat(customQuantity) || 0;
    const moqNumber = extractNumber(matchedRow.minimumOrderQuantity) || 1;
    return (qty * vendorPrice) / moqNumber;
  }
  return vendorPrice;
};

// Loose multi-token + character subsequence search
const matchesLooseSearch = (searchQuery, ...fields) => {
  const q = String(searchQuery || "").trim().toLowerCase();
  if (!q) return true;

  const haystack = fields
    .filter(Boolean)
    .join(" ")
    .toLowerCase()
    .replace(/[,._-]+/g, " ");

  const tokens = q.split(/[\s,]+/).filter(Boolean);
  return tokens.every((token) => {
    if (haystack.includes(token)) return true;
    let tIdx = 0;
    for (let i = 0; i < haystack.length && tIdx < token.length; i++) {
      if (haystack[i] === token[tIdx]) tIdx++;
    }
    return tIdx === token.length;
  });
};

const AddDecOrder = () => {
  const [dishName, setDishName] = useState("");
  const [productprice, setProductPrice] = useState("");
  const [date, setDate] = useState("");
  const [selectedEvent, setSelectedEvent] = useState("");
  const [customerNumber, setCustomerNumber] = useState("");
  const [address, setAddress] = useState("");
  const [googleLocation, setGoogleLocation] = useState("");
  const [timeSlot, setTimeSlot] = useState("");
  const [city, setCity] = useState("");
  const [pincode, setPincode] = useState("");
  const [product, setProduct] = useState(null);
  const [isContinueClicked, setIsContinueClicked] = useState(false);
  const [showProductDetails, setShowProductDetails] = useState(false);
  const [pincodeMessage, setPincodeMessage] = useState("");
  const [pincodeMessageColor, setPincodeMessageColor] = useState("");
  const [totalamount, setTotalAmount] = useState("");
  const [advanceamount, setAdvanceAmount] = useState("");
  const [balanceamount, setBalanceAmount] = useState("");
  const [orderTakenBy, setOrderTakenBy] = useState("");
  const [inclusion, setInclusion] = useState([]);
  const [products, setProducts] = useState([{ name: "", price: "" }]);
  const [comment, setComment] = useState("");
  const [dishNameError, setDishNameError] = useState("");
  const [formErrors, setFormErrors] = useState({});
  const [commentFields, setCommentFields] = useState([0]);
  const [inclusionFields, setInclusionFields] = useState([0]);
  const [customInclusion, setCustomInclusion] = useState([""]);
  const [discountAmount, setDiscountAmount] = useState("");
  const [isDesignUploaded, setIsDesignUploaded] = useState(false);

  // Dynamic Material Master & Order-Specific Inclusion Customization States
  const [materialMasterData, setMaterialMasterData] = useState([]);
  const [originalOrderInclusions, setOriginalOrderInclusions] = useState([]);
  const [orderInclusions, setOrderInclusions] = useState([]);
  const [editingInclusionIdx, setEditingInclusionIdx] = useState(null);
  const [materialSearchText, setMaterialSearchText] = useState("");

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [messageColor, setMessageColor] = useState("");

  const [customerId, setCustomerId] = useState(null);
  const [showPopup, setShowPopup] = useState(false);
  const [newCustomerName, setNewCustomerName] = useState("");
  const [newCustomerPhone, setNewCustomerPhone] = useState("");
  const [customOrderImage, setCustomOrderImage] = useState(null);
  const [customOrderImagePreview, setCustomOrderImagePreview] = useState("");
  const [uploadedDesignName, setUploadedDesignName] = useState("");
  const [selectedItems, setSelectedItems] = useState({});
  const [teams, setTeams] = useState([]);
  const [isOrderCreated, setIsOrderCreated] = useState(false);

  // Wonderland Event states
  const [wonderlandevent, setWonderlandEvent] = useState("");
  const [eventResponse, setEventResponse] = useState({});
  const [eventFormData, setEventFormData] = useState({
    userId: "",
    eventType: "",
    hostName: "",
    eventDate: "",
    eventTime: "",
    location: "",
    googleMapLink: "",
    fromInternational: "NO",
    orderId: "",
  });
  const [productSuggestions, setProductSuggestions] = useState([]);
  const [showProductDropdown, setShowProductDropdown] = useState(false);
  const [isProductSelected, setIsProductSelected] = useState(false);

  const [addonData, setAddonData] = useState([]);
  const [addonIds, setAddonIds] = useState([]);

  // Fetch Material Master Data for Dynamic Inclusion Replacement
  useEffect(() => {
    const fetchMaterialMaster = async () => {
      try {
        const res = await axios.get(`${BASE_URL}${GET_MATERIAL_FILTER_DATA}`);
        const specsData = res.data?.data?.specs;
        if (Array.isArray(specsData)) {
          setMaterialMasterData(specsData);
        }
      } catch (err) {
        console.error("Error fetching material master data:", err);
      }
    };
    fetchMaterialMaster();
  }, []);

  const materialComboOptions = useMemo(() => {
    return materialMasterData
      .filter((row) => row?.value)
      .map((row, idx) => ({
        uid: row._id || `${row.value}-${row.type}-${row.material}-${idx}`,
        specs: row.value || "",
        type: row.type || "",
        material: row.material || "",
        comboLabel: formatComboLabel(row.value, row.type, row.material),
        row,
      }));
  }, [materialMasterData]);

  // Compute Inclusion Changes & Price Difference for this specific Order
  const { inclusionChangesList, totalInclusionPriceDiff } = useMemo(() => {
    if (!orderInclusions.length) {
      return { inclusionChangesList: [], totalInclusionPriceDiff: 0 };
    }

    const changes = [];
    let diffSum = 0;

    orderInclusions.forEach((curr, idx) => {
      const orig = originalOrderInclusions[idx];
      if (!orig) return;

      const origText = (orig.previewText || buildInclusionLineText(orig)).trim();
      const currText = (curr.previewText || buildInclusionLineText(curr)).trim();
      const origPrice = Number(orig.price) || 0;
      const currPrice = Number(curr.price) || 0;
      const itemDiff = Number((currPrice - origPrice).toFixed(2));

      const isModified =
        origText !== currText ||
        orig.specs !== curr.specs ||
        orig.type !== curr.type ||
        orig.material !== curr.material ||
        String(orig.customQuantity || "") !== String(curr.customQuantity || "");

      if (isModified) {
        diffSum += itemDiff;
        changes.push({
          index: idx,
          originalText: origText,
          updatedText: currText,
          originalPrice: origPrice,
          updatedPrice: currPrice,
          priceDifference: itemDiff,
          originalItem: orig,
          updatedItem: curr,
        });
      }
    });

    return {
      inclusionChangesList: changes,
      totalInclusionPriceDiff: Number(diffSum.toFixed(2)),
    };
  }, [orderInclusions, originalOrderInclusions]);

  const handleReplaceOrderInclusion = (index, selectedOption) => {
    if (!selectedOption?.row) return;
    const matched = selectedOption.row;

    setOrderInclusions((prev) =>
      prev.map((inc, idx) => {
        if (idx !== index) return inc;

        const defaultQty =
          inc.customQuantity ||
          extractNumber(matched.minimumOrderQuantity) ||
          1;
        const customQuantity =
          matched.materialCategory === "Consumable" ? defaultQty : "";

        const updated = {
          ...inc,
          specs: matched.value || "",
          type: matched.type || "",
          material: matched.material || "",
          rentedConsumable: matched.materialCategory || "",
          moq: matched.minimumOrderQuantity || "",
          customQuantity,
          matchedRow: matched,
          price: getCalculatedItemPrice(
            matched,
            matched.materialCategory,
            customQuantity
          ),
        };
        updated.previewText = buildInclusionLineText(updated);
        return updated;
      })
    );
    setEditingInclusionIdx(null);
    setMaterialSearchText("");
  };

  const handleOrderInclusionQtyChange = (index, newQtyValue) => {
    setOrderInclusions((prev) =>
      prev.map((inc, idx) => {
        if (idx !== index) return inc;

        const updated = {
          ...inc,
          customQuantity: newQtyValue,
        };
        updated.price = getCalculatedItemPrice(
          updated.matchedRow,
          updated.rentedConsumable,
          newQtyValue
        );
        updated.previewText = buildInclusionLineText(updated);
        return updated;
      })
    );
  };

  const handleResetOrderInclusion = (index) => {
    const orig = originalOrderInclusions[index];
    if (!orig) return;
    setOrderInclusions((prev) =>
      prev.map((inc, idx) => (idx === index ? { ...orig } : inc))
    );
    if (editingInclusionIdx === index) {
      setEditingInclusionIdx(null);
      setMaterialSearchText("");
    }
  };

  const createWonderlandEvent = async (orderId) => {
    try {
      const response = await axios.post(
        `${BASE_URL}${CREATE_WONDERLAND_EVENT}`,
        {
          ...eventFormData,
          orderId,
        }
      );
      if (response.status === 200 || response.status === 201) {
        setEventResponse(response?.data?.data);
      }
    } catch (error) {
      console.error("Error creating wonderland event:", error);
      alert("There was an error creating wonderland event.");
    }
  };

  const getTeams = async (number = "") => {
    try {
      setLoading(true);
      let url = `${BASE_URL}/api/team/getAll`;
      if (number) {
        url += `?number=${encodeURIComponent(number)}`;
      }
      const response = await fetch(url);
      const contentType = response.headers.get("content-type");
      if (!contentType || !contentType.includes("application/json")) {
        const text = await response.text();
        console.error("API returned non-JSON response:", text);
        throw new Error(
          "Invalid API response. Please check BASE_URL and API route."
        );
      }

      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.message || "Failed to fetch teams");
      }
      setTeams(result.data || []);
    } catch (error) {
      console.error("Get team error:", error);
      alert(error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    getTeams();
  }, []);

  const uploadOrderDesign = async () => {
    if (!customOrderImage) {
      alert("Please select an image first");
      return;
    }

    try {
      setLoading(true);
      const formData = new FormData();
      formData.append("file", customOrderImage);

      const response = await axios.post(
        `${BASE_URL}/api/decoration_image_upload`,
        formData
      );

      if (response.data.error) {
        throw new Error(response.data.message);
      }

      setUploadedDesignName(response.data.data);
      setIsDesignUploaded(true);
      alert("Order design uploaded successfully!");
    } catch (error) {
      console.error("Image upload error:", error);
      alert(error.message || "Image upload failed");
    } finally {
      setLoading(false);
    }
  };

  const toggleItem = (id) => {
    setSelectedItems((prev) => ({
      ...prev,
      [id]: prev[id] ? undefined : { quantity: 1 },
    }));
  };

  const changeQuantity = (id, delta) => {
    setSelectedItems((prev) => {
      const qty = prev[id]?.quantity || 1;
      const newQty = Math.max(1, qty + delta);
      return {
        ...prev,
        [id]: { quantity: newQty },
      };
    });
  };

  const handleInputChange = (index, field, value) => {
    const newProducts = [...products];
    newProducts[index][field] = value;
    setProducts(newProducts);
  };

  const addProduct = () => {
    setProducts([...products, { name: "", price: "" }]);
  };

  const handleComment = (index, value) => {
    const lines = comment.split("\n");
    lines[index] = value;
    setComment(lines.join("\n"));
  };

  const addCommentField = () => {
    setCommentFields([...commentFields, commentFields.length]);
  };

  const handleInclusionChange = (index, value) => {
    setCustomInclusion((prev) => {
      const updated = [...prev];
      updated[index] = value;
      return updated;
    });
  };

  const addInclusionField = () => {
    setInclusionFields((prev) => [...prev, prev.length]);
    setCustomInclusion((prev) => [...prev, ""]);
  };

  const fetchProducts = async () => {
    if (!dishName.trim()) {
      setDishNameError("Please enter product name");
      return;
    }

    try {
      setLoading(true);
      setDishNameError("");
      const url = `${BASE_URL}${GET_DECORATION_BY_NAME_PANEL}${encodeURIComponent(
        dishName.trim()
      )}`;

      const response = await axios.get(url);
      const fetched = response.data?.data || [];
      setProductSuggestions(fetched);
      setShowProductDropdown(fetched.length > 0);
      setIsContinueClicked(true);
      if (fetched.length === 0) {
        setDishNameError("No product found");
      }
    } catch (error) {
      console.error("Error fetching products:", error.message);
      setProductSuggestions([]);
      setShowProductDropdown(false);
      setDishNameError("Unable to fetch products");
    } finally {
      setLoading(false);
    }
  };

  const handleProductInputChange = (e) => {
    const value = e.target.value;
    setDishName(value);
    setProduct(null);
    setIsProductSelected(false);
    setShowProductDetails(false);
    setIsContinueClicked(false);
    setProductSuggestions([]);
    setDishNameError("");
    setOriginalOrderInclusions([]);
    setOrderInclusions([]);
    setEditingInclusionIdx(null);

    setFormErrors((prev) => ({
      ...prev,
      dishName: "",
    }));
  };

  const handleProductInputClick = () => {
    if (isProductSelected) {
      setShowProductDropdown(true);
      return;
    }

    if (isContinueClicked && productSuggestions.length > 0) {
      setShowProductDropdown(true);
    }
  };

  useEffect(() => {
    if (pincode) {
      if (pincodes.includes(pincode)) {
        setPincodeMessage("Pincode available");
        setPincodeMessageColor("green");
      } else {
        setPincodeMessage("Pincode not available");
        setPincodeMessageColor("red");
      }
    } else {
      setPincodeMessage("");
      setPincodeMessageColor("");
    }
  }, [pincode]);

  const handleCheckCustomer = async (e) => {
    e.preventDefault();
    setMessage("");
    setLoading(true);

    try {
      const response = await axios.post(`${BASE_URL}${ADMIN_USER_LIST}`, {
        phone: customerNumber,
        per_page: 1,
        role: "customer",
      });

      const users = response?.data?.data?.users || [];

      if (users.length > 0) {
        setMessage("Customer exists.");
        setMessageColor("green");
        setCustomerId(users[0]);
      } else {
        setMessage("Customer does not exist.");
        setMessageColor("red");
        setShowPopup(true);
      }
    } catch (err) {
      setMessage("An error occurred while checking the customer.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddCustomer = async () => {
    const requestData = {
      name: newCustomerName,
      phone: newCustomerPhone,
      email: "",
      role: "customer",
    };
    try {
      const response = await axios.post(
        `${BASE_URL}/api/admin/user_signup`,
        requestData
      );
      setCustomerId(response.data.dataToSave);
      setMessage("Customer successfully added.");
      window.location.reload();
      setMessageColor("green");
      setShowPopup(false);
    } catch (err) {
      console.error("Error adding customer:", err);
      setMessage("Failed to add customer.");
      setMessageColor("red");
    }
  };

  const saveAddress = async () => {
    try {
      const url = BASE_URL + SAVE_LOCATION_ENDPOINT;
      const requestDataa = {
        address1: address,
        address2: googleLocation,
        locality: city,
        city: city,
        userId: customerId,
      };

      const response = await axios.post(url, requestDataa, {
        headers: {
          "Content-Type": "application/json",
        },
      });

      if (response.status === API_SUCCESS_CODE) {
        return response.data.data._id;
      } else {
        console.error("Failed to save address", response.status);
        return null;
      }
    } catch (error) {
      console.log("Error in saveAddress:", error.message);
      return null;
    }
  };

  const [lloading, setlLoading] = useState(false);
  const handleSubmit = async (e, isEmergency = false) => {
    e.preventDefault();
    const errors = {};

    if (!dishName.trim() || !product) {
      errors.dishName = "Please select a product";
    }

    if (!customerNumber.trim() || customerNumber.length !== 10) {
      errors.customerNumber = "Please enter 10 digit customer number";
    }

    if (!orderTakenBy.trim()) {
      errors.orderTakenBy = "Please select order taken by";
    }

    if (!date) {
      errors.date = "Please select date";
    }

    if (!timeSlot) {
      errors.timeSlot = "Please select time slot";
    }

    if (!city) {
      errors.city = "Please select city";
    }

    if (!pincode.trim()) {
      errors.pincode = "Please enter pincode";
    }

    if (!address.trim()) {
      errors.address = "Please enter address";
    }

    if (!totalamount.trim()) {
      errors.totalamount = "Please enter total amount";
    }

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    setFormErrors({});
    setlLoading(true);

    const add_on = Object.keys(selectedItems)
      .map((id) => {
        const item = addonData.find((i) => i._id === id);
        if (!item) return null;

        return {
          ...item,
          quantity: selectedItems[id]?.quantity || 1,
          totalPrice: (item?.price || 0) * (selectedItems[id]?.quantity || 1),
        };
      })
      .filter(Boolean);

    const addOnProduct = products
      .filter((p) => p.name)
      .map((p) => ({
        title: p?.name,
        price: p?.price || 0,
        totalPrice: p?.price || 0,
        quantity: 1,
      }));
    const combinedAddOns = [...add_on, ...addOnProduct];
    const formattedDate = date ? formatDate(date) : null;

    const addressID = await saveAddress();

    if (!addressID) {
      console.error("Address ID is missing");
      setlLoading(false);
      return;
    }

    const requestData = {
      add_on: combinedAddOns,
      phone_no: customerNumber,
      toId: "",
      order_time: timeSlot.value,
      no_of_people: 0,
      type: 1,
      fromId: customerId,
      is_discount: "0",
      addressId: addressID,
      order_pincode: pincode,
      order_date: formattedDate,
      no_of_burner: 0,
      order_locality: city,
      total_amount: totalamount,
      orderApplianceIds: [],
      payable_amount: totalamount,
      advance_amount: advanceamount,
      is_gst: "0",
      order_type: true,
      items: [product._id],
      decoration_comments: comment,
      status: isEmergency ? 0 : 1,
      balance_amount: balanceamount,
      order_taken_by: orderTakenBy,
      eventName: selectedEvent,
      // Order-specific dynamic inclusions + original snapshot + diff log
      inclusionVariables: orderInclusions,
      originalInclusionVariables: originalOrderInclusions,
      inclusionChanges: inclusionChangesList,
      inclusionPriceDifference: totalInclusionPriceDiff,
      customInclusion: customInclusion.filter((item) => item.trim() !== ""),
      isPaymentDone: !isEmergency,
      isEmergencyOrder: isEmergency,
      order_status: isEmergency ? 7 : 0,
      customProductImage:
        product?.name === "Custom Product" ? uploadedDesignName : "",
    };

    try {
      const response = await axios.post(
        `${BASE_URL}${CONFIRM_ORDER_ENDPOINT}`,
        requestData
      );

      if (response.status === 200 || response.status === 201) {
        if (wonderlandevent) {
          createWonderlandEvent(response.data.data.order_id);
        }
      }
      setIsOrderCreated(true);
      alert("Order created successfully!");
    } catch (error) {
      console.error("Error creating order:", error);
      alert("There was an error creating the order. Please try again.");
    } finally {
      setlLoading(false);
    }
  };

  const timeSlotOptions = [
    { value: "7:00 AM - 10:00 AM", label: "7:00 AM - 10:00 AM" },
    { value: "10:00 AM - 1:00 PM", label: "10:00 AM - 1:00 PM" },
    { value: "1:00 PM - 4:00 PM", label: "1:00 PM - 4:00 PM" },
    { value: "4:00 PM - 7:00 PM", label: "4:00 PM - 7:00 PM" },
    { value: "7:00 PM - 10:00 PM", label: "7:00 PM - 10:00 PM" },
  ];

  useEffect(() => {
    const balance = totalamount - advanceamount;
    setBalanceAmount(balance);
  }, [totalamount, advanceamount]);

  const convertToISO = (d) => {
    if (!d) return "";
    return new Date(`${d}T00:00:00.000Z`).toISOString();
  };

  useEffect(() => {
    setEventFormData((prev) => ({
      ...prev,
      userId: customerId?._id || "",
      eventType: selectedEvent || "",
      hostName: wonderlandevent || "",
      eventDate: (date && convertToISO(date)) || "",
      location: address || "",
      googleMapLink: googleLocation || "",
    }));
  }, [customerId, wonderlandevent, date, address, googleLocation, selectedEvent]);

  const proDuctInclusions = (prod) => {
    // If dynamic order inclusions exist, format them with change annotations
    if (orderInclusions.length > 0) {
      return orderInclusions
        .map((curr, idx) => {
          const orig = originalOrderInclusions[idx];
          const origText = (
            orig?.previewText || buildInclusionLineText(orig || {})
          ).trim();
          const currText = (
            curr.previewText || buildInclusionLineText(curr)
          ).trim();

          if (orig && origText !== currText) {
            const diff =
              (Number(curr.price) || 0) - (Number(orig.price) || 0);
            const diffStr =
              diff > 0
                ? ` [+₹${diff.toFixed(0)}]`
                : diff < 0
                ? ` [-₹${Math.abs(diff).toFixed(0)}]`
                : "";
            return `- ${currText} (Changed from: ${origText})${diffStr}`;
          }
          return `- ${currText}`;
        })
        .join("\n");
    }

    if (!prod?.inclusion || prod.inclusion.length === 0) {
      return "No inclusion details available";
    }

    const inclusionItems = prod.inclusion[0]
      .replace(/<[^>]*>/g, "")
      .replace(/&#[^;]*;/g, " ")
      .split("-")
      .map((item) => item.trim())
      .filter((item) => item);

    return inclusionItems.map((item) => `- ${item}`).join("\n");
  };

  const copyOrderSummary = () => {
    let addons = "";
    const resolvedMedia = getPrimaryProductMedia(product, uploadedDesignName);
    const finalMediaUrl = resolvedMedia.url
      ? encodeURI(resolvedMedia.url)
      : "N/A";
    const mediaLabel = resolvedMedia.isVideo
      ? "Product Video URL"
      : "Product Image URL";

    const inclusionSummary = proDuctInclusions(product);

    const selectedAddonItems = Object.keys(selectedItems || {})
      .map((id) => {
        const item = addonData?.find(
          (addon) => String(addon._id) === String(id)
        );
        if (!item) return null;

        const quantity = selectedItems[id]?.quantity || 1;
        const itemPrice = Number(item.price) || 0;
        const itemTotal = itemPrice * quantity;

        return {
          title: item.title,
          price: itemPrice,
          quantity,
          totalPrice: itemTotal,
        };
      })
      .filter(Boolean);

    selectedAddonItems.forEach((item, index) => {
      addons += `\n  ${index + 1}. ${item.title}: ₹${item.price} × ${item.quantity} = ₹${item.totalPrice}`;
    });

    const manualAddons = products?.filter((item) => item.name?.trim()) || [];

    manualAddons.forEach((item, index) => {
      const addonIndex = selectedAddonItems.length + index + 1;
      addons += `\n  ${addonIndex}. ${item.name}: ₹${Number(item.price) || 0}`;
    });

    if (!addons) {
      addons = "\n  None";
    }

    const customInclusionSummary =
      customInclusion
        ?.filter((item) => item.trim() !== "")
        .map((item, index) => `  ${index + 1}. ${item}`)
        .join("\n") || "";

    let inclusionText = "";
    if (inclusionSummary) {
      inclusionText += `\n*Inclusions*:\n${inclusionSummary}\n`;
    }
    if (customInclusionSummary) {
      inclusionText += `\n*Custom Inclusions*:\n${customInclusionSummary}\n`;
    }
    if (inclusionChangesList.length > 0) {
      const sign = totalInclusionPriceDiff > 0 ? "+" : "";
      inclusionText += `*Inclusion Change Price Impact*: ${sign}₹${totalInclusionPriceDiff}\n`;
    }

    const orderSummary = `
  *Decoration Order Details*
  
  Date: ${date}
  Time Slot: ${timeSlot?.label || ""}
  Contact Number: ${customerNumber}
  Address: ${address}
  Google Map Location: ${googleLocation}
  
  Total Amount: ₹${totalamount || "N/A"}
  Advance Amount: ₹${advanceamount || "N/A"}
  Balance Amount: ₹${balanceamount || "N/A"}
  
  Product site Url :${product?.productUrl || "N/A"}
  *Product Name*: ${dishName}
  ${mediaLabel}: ${finalMediaUrl}
  
  *Add-On Items*:
  ${addons}
  
${inclusionText}
  
  Comment: ${comment}
  Order Taken By: ${orderTakenBy}
    `;

    navigator.clipboard.writeText(orderSummary.trim());
    alert("Order summary copied!");
  };

  useEffect(() => {
    if (!addonIds || addonIds.length === 0) return;

    const getAddons = async () => {
      try {
        const query = new URLSearchParams();
        addonIds.forEach((id) => {
          if (id) query.append("ids", id);
        });

        if ([...query].length === 0) return;

        const url = `${BASE_URL}/api/addon/get?${query.toString()}`;
        const response = await fetch(url);
        const resData = await response.json();

        if (!response.ok || resData.error) {
          throw new Error(resData.message || "Failed to fetch addons");
        }

        setAddonData(resData.data || []);
      } catch (error) {
        console.error("Error fetching addons:", error);
      }
    };

    getAddons();
  }, [addonIds]);

  return (
    <div style={{ display: "flex", gap: "10px" }}>
      <div className="createDecor-container">
        <h2 className="createOrder pageHeading">Create Decoration Order</h2>
        <form className="orderCreation form" onSubmit={handleSubmit}>
          {/* product check */}
          <div className="top-product-details">
            <div>
              <div className="product-search-wrapper">
                <label htmlFor="dishName">Product Name *</label>

                <input
                  type="text"
                  id="dishName"
                  className="product-input"
                  value={dishName}
                  onChange={handleProductInputChange}
                  onClick={handleProductInputClick}
                  placeholder="Product Name"
                  required
                />

                {/* Continue button */}
                <span style={{ marginLeft: "10px" }}>
                  {!isProductSelected && (
                    <button
                      type="button"
                      className="orderCheck-btn"
                      onClick={fetchProducts}
                      disabled={loading || !dishName.trim()}
                      style={{ marginTop: "10px" }}
                    >
                      {loading ? "Searching..." : "Continue"}
                    </button>
                  )}
                </span>

                {dishNameError && (
                  <p style={{ color: "red", marginTop: "5px" }}>
                    {dishNameError}
                  </p>
                )}

                {/* Product Dropdown */}
                {showProductDropdown && productSuggestions.length > 0 && (
                  <div className="product-suggestions-dropdown">
                    {productSuggestions.map((item) => (
                      <div
                        key={item._id}
                        className="product-suggestion-item"
                        onMouseDown={(e) => {
                          e.preventDefault();

                          setDishName(item.name);
                          setProduct(item);
                          setCustomOrderImage(null);
                          setCustomOrderImagePreview("");
                          setAddonIds(item.addons || []);
                          setProductPrice(item.price);
                          setInclusion(item.inclusion || []);

                          // Initialize Order-specific dynamic inclusions snapshot
                          let parsedVars = [];
                          if (Array.isArray(item.inclusionVariables)) {
                            parsedVars = item.inclusionVariables;
                          } else if (
                            typeof item.inclusionVariables === "string" &&
                            item.inclusionVariables.trim()
                          ) {
                            try {
                              parsedVars = JSON.parse(item.inclusionVariables);
                            } catch {
                              parsedVars = [];
                            }
                          }

                          const normalizedVars = parsedVars.map((inc, idx) => ({
                            ...inc,
                            id: inc.id || `ord-inc-${idx + 1}`,
                            previewText:
                              inc.previewText || buildInclusionLineText(inc),
                          }));

                          setOriginalOrderInclusions(
                            normalizedVars.map((v) => ({ ...v }))
                          );
                          setOrderInclusions(
                            normalizedVars.map((v) => ({ ...v }))
                          );
                          setEditingInclusionIdx(null);
                          setMaterialSearchText("");

                          setShowProductDetails(true);
                          setShowProductDropdown(false);
                          setDishNameError("");
                          setIsProductSelected(true);
                          setIsContinueClicked(true);
                        }}
                      >
                        <div className="product-suggestion-image-wrapper">
                          <ProductMediaPreview
                            product={item}
                            alt={item.name || "Product"}
                            className="product-suggestion-image"
                            hideOnError
                          />
                        </div>

                        <div className="product-suggestion-details">
                          <div className="product-suggestion-name">
                            {item.name}
                          </div>

                          {item.price !== undefined && item.price !== null && (
                            <div className="product-suggestion-price">
                              ₹{item.price}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {showProductDetails && product && (
                <>
                  <div style={{ display: "flex", gap: "10px" }}>
                    <div>
                      <label htmlFor="customerNumber">Customer Number*</label>
                      <input
                        type="text"
                        id="customerNumber"
                        className="number-input"
                        value={customerNumber}
                        onInput={(e) => {
                          const value = e.target.value.replace(/\D/g, "");
                          setCustomerNumber(value);

                          setFormErrors((prev) => ({
                            ...prev,
                            customerNumber: "",
                          }));
                        }}
                        placeholder="Customer Number"
                        required
                        maxLength={10}
                        pattern="\d{10}"
                        inputMode="numeric"
                      />
                      {formErrors.customerNumber && (
                        <p style={{ color: "red", marginTop: "5px" }}>
                          {formErrors.customerNumber}
                        </p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="orderTakenBy">Order Taken By*</label>
                      <SearchWithDropDown
                        options={teams?.map((team) => team.name) || []}
                        selectedValue={orderTakenBy}
                        onChange={(value) => {
                          setOrderTakenBy(value);

                          setFormErrors((prev) => ({
                            ...prev,
                            orderTakenBy: "",
                          }));
                        }}
                        placeholder="Search Team..."
                      />
                      {formErrors.orderTakenBy && (
                        <p style={{ color: "red", marginTop: "5px" }}>
                          {formErrors.orderTakenBy}
                        </p>
                      )}
                    </div>
                  </div>
                  <div>
                    {message !== "Customer exists." ? (
                      <div>
                        <button
                          className="orderCheck-btn"
                          onClick={handleCheckCustomer}
                          disabled={loading || customerNumber.length !== 10}
                        >
                          {loading ? "Checking..." : "Check Customer"}
                        </button>
                        {<p style={{ color: messageColor }}>{message}</p>}
                      </div>
                    ) : (
                      <div></div>
                    )}
                  </div>
                  {message == "Customer exists." && (
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "10px",
                      }}
                    >
                      <div>
                        <label htmlFor="date">Date *</label>
                        <input
                          type="date"
                          id="date"
                          value={date}
                          onChange={(e) => {
                            setDate(e.target.value);

                            setFormErrors((prev) => ({
                              ...prev,
                              date: "",
                            }));
                          }}
                          required
                        />
                        {formErrors.date && (
                          <p style={{ color: "red", marginTop: "5px" }}>
                            {formErrors.date}
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="timeSlot"
                          style={{
                            display: "block",
                            marginBottom: "10px",
                          }}
                        >
                          Time Slot*
                        </label>
                        <Select
                          options={timeSlotOptions}
                          value={timeSlot}
                          onChange={(selectedOption) => {
                            setTimeSlot(selectedOption);

                            setFormErrors((prev) => ({
                              ...prev,
                              timeSlot: "",
                            }));
                          }}
                          placeholder="Select Time Slot"
                          required
                        />
                        {formErrors.timeSlot && (
                          <p style={{ color: "red", marginTop: "5px" }}>
                            {formErrors.timeSlot}
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
            {showProductDetails && (
              <div className="product-image">
                <div>
                  <ProductMediaPreview
                    product={product}
                    customImageFileName={uploadedDesignName}
                    alt="Product"
                    style={{
                      width: "200px",
                      height: "200px",
                      objectFit: "cover",
                      borderRadius: "6px",
                    }}
                    hideOnError
                  />
                </div>
                <div style={{ fontSize: "18px" }}>₹ {productprice}</div>
              </div>
            )}
          </div>

          {/* PRODUCT INCLUSIONS (Dynamic Order-Level Customization or Static Fallback) */}
          {message === "Customer exists." && (
            <div
              className="ProductInclusions"
              style={{
                border: "1px solid #d8c7d6",
                marginTop: "12px",
                padding: "14px",
                borderRadius: "8px",
                backgroundColor: "#fdfafd",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: "10px",
                }}
              >
                <label style={{ fontWeight: 700, margin: 0 }}>
                  Product Inclusions{" "}
                  {orderInclusions.length > 0 && "(Order-Specific Customizable)"}
                </label>

                {inclusionChangesList.length > 0 && (
                  <span
                    style={{
                      fontSize: "13px",
                      fontWeight: 700,
                      padding: "3px 10px",
                      borderRadius: "12px",
                      backgroundColor:
                        totalInclusionPriceDiff > 0
                          ? "#fff3e0"
                          : totalInclusionPriceDiff < 0
                          ? "#e8f5e9"
                          : "#f3e5f5",
                      color:
                        totalInclusionPriceDiff > 0
                          ? "#e65100"
                          : totalInclusionPriceDiff < 0
                          ? "#2e7d32"
                          : "#7b1fa2",
                    }}
                  >
                    {inclusionChangesList.length} Changed • Price Diff:{" "}
                    {totalInclusionPriceDiff > 0 ? "+" : ""}₹
                    {totalInclusionPriceDiff}
                  </span>
                )}
              </div>

              {orderInclusions.length > 0 ? (
                <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                  {orderInclusions.map((inc, idx) => {
                    const orig = originalOrderInclusions[idx];
                    const origText = (
                      orig?.previewText || buildInclusionLineText(orig || {})
                    ).trim();
                    const currText = (
                      inc.previewText || buildInclusionLineText(inc)
                    ).trim();
                    const isChanged = orig && origText !== currText;
                    const itemPriceDiff = orig
                      ? Number(
                          (
                            (Number(inc.price) || 0) -
                            (Number(orig.price) || 0)
                          ).toFixed(2)
                        )
                      : 0;
                    const isEditingThis = editingInclusionIdx === idx;

                    const filteredOptions = materialComboOptions.filter((opt) =>
                      matchesLooseSearch(
                        materialSearchText,
                        opt.comboLabel,
                        opt.row?.materialCategory
                      )
                    );

                    return (
                      <div
                        key={inc.id || idx}
                        style={{
                          padding: "10px 12px",
                          borderRadius: "6px",
                          border: isChanged
                            ? "1px solid #924286"
                            : "1px solid #e5dce4",
                          backgroundColor: isChanged ? "#fcf4fb" : "#fff",
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            gap: "10px",
                            flexWrap: "wrap",
                          }}
                        >
                          <div style={{ flex: 1 }}>
                            <div style={{ fontWeight: 600, fontSize: "14px" }}>
                              • {currText}
                            </div>

                            {isChanged && (
                              <div
                                style={{
                                  fontSize: "12px",
                                  color: "#733069",
                                  marginTop: "3px",
                                }}
                              >
                                <strong>Original:</strong>{" "}
                                <span style={{ textDecoration: "line-through" }}>
                                  {origText}
                                </span>{" "}
                                •{" "}
                                <strong>
                                  Diff: {itemPriceDiff > 0 ? "+" : ""}₹
                                  {itemPriceDiff}
                                </strong>
                              </div>
                            )}
                          </div>

                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: "6px",
                            }}
                          >
                            {inc.rentedConsumable === "Consumable" && (
                              <div
                                style={{
                                  display: "flex",
                                  alignItems: "center",
                                  gap: "4px",
                                }}
                              >
                                <span style={{ fontSize: "12px", color: "#555" }}>
                                  Qty:
                                </span>
                                <input
                                  type="number"
                                  min="1"
                                  value={inc.customQuantity || ""}
                                  onChange={(e) =>
                                    handleOrderInclusionQtyChange(
                                      idx,
                                      e.target.value
                                    )
                                  }
                                  style={{
                                    width: "65px",
                                    padding: "4px 6px",
                                    borderRadius: "4px",
                                    border: "1px solid #ccc",
                                    fontSize: "13px",
                                  }}
                                />
                              </div>
                            )}

                            <button
                              type="button"
                              onClick={() => {
                                if (isEditingThis) {
                                  setEditingInclusionIdx(null);
                                  setMaterialSearchText("");
                                } else {
                                  setEditingInclusionIdx(idx);
                                  setMaterialSearchText("");
                                }
                              }}
                              style={{
                                padding: "4px 10px",
                                fontSize: "12px",
                                fontWeight: 600,
                                borderRadius: "4px",
                                border: "1px solid #924286",
                                backgroundColor: isEditingThis
                                  ? "#924286"
                                  : "#fff",
                                color: isEditingThis ? "#fff" : "#924286",
                                cursor: "pointer",
                              }}
                            >
                              {isEditingThis ? "Close" : "Change"}
                            </button>

                            {isChanged && (
                              <button
                                type="button"
                                onClick={() => handleResetOrderInclusion(idx)}
                                style={{
                                  padding: "4px 8px",
                                  fontSize: "12px",
                                  borderRadius: "4px",
                                  border: "1px solid #d32f2f",
                                  backgroundColor: "#fff",
                                  color: "#d32f2f",
                                  cursor: "pointer",
                                }}
                              >
                                Reset
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Inline Searchable Replacement Picker */}
                        {isEditingThis && (
                          <div
                            style={{
                              marginTop: "10px",
                              paddingTop: "10px",
                              borderTop: "1px dashed #d8c7d6",
                            }}
                          >
                            <input
                              type="text"
                              value={materialSearchText}
                              onChange={(e) =>
                                setMaterialSearchText(e.target.value)
                              }
                              placeholder="Search replacement material (e.g. red pastel balloon, golden cutout)..."
                              autoFocus
                              style={{
                                width: "100%",
                                padding: "8px 10px",
                                borderRadius: "5px",
                                border: "1px solid #924286",
                                fontSize: "13px",
                                boxSizing: "border-box",
                              }}
                            />

                            <div
                              style={{
                                maxHeight: "200px",
                                overflowY: "auto",
                                marginTop: "6px",
                                border: "1px solid #e0d4de",
                                borderRadius: "5px",
                                backgroundColor: "#fff",
                              }}
                            >
                              {filteredOptions.length > 0 ? (
                                filteredOptions.slice(0, 40).map((opt) => (
                                  <div
                                    key={opt.uid}
                                    onClick={() =>
                                      handleReplaceOrderInclusion(idx, opt)
                                    }
                                    style={{
                                      padding: "8px 10px",
                                      borderBottom: "1px solid #f2ecf1",
                                      cursor: "pointer",
                                      display: "flex",
                                      justifyContent: "space-between",
                                      alignItems: "center",
                                      fontSize: "13px",
                                    }}
                                    onMouseEnter={(e) =>
                                      (e.currentTarget.style.backgroundColor =
                                        "#fcf6fb")
                                    }
                                    onMouseLeave={(e) =>
                                      (e.currentTarget.style.backgroundColor =
                                        "#fff")
                                    }
                                  >
                                    <span style={{ fontWeight: 600 }}>
                                      {opt.comboLabel}
                                    </span>
                                    <span
                                      style={{
                                        fontSize: "12px",
                                        color: "#666",
                                      }}
                                    >
                                      {opt.row?.materialCategory || "-"} • ₹
                                      {opt.row?.vendorMaterialPrice || 0} (MOQ:{" "}
                                      {opt.row?.minimumOrderQuantity || "-"})
                                    </span>
                                  </div>
                                ))
                              ) : (
                                <div
                                  style={{
                                    padding: "10px",
                                    fontSize: "13px",
                                    color: "#777",
                                  }}
                                >
                                  No matching material found
                                </div>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : inclusion?.length > 0 ? (
                <div
                  style={{ marginTop: "8px" }}
                  dangerouslySetInnerHTML={{
                    __html: inclusion.join(""),
                  }}
                />
              ) : (
                <div style={{ marginTop: "8px" }}>No inclusions available</div>
              )}

              {customInclusion?.some((item) => item.trim() !== "") && (
                <div style={{ marginTop: "15px" }}>
                  <ul style={{ paddingLeft: "22px" }}>
                    {customInclusion
                      .filter((item) => item.trim() !== "")
                      .map((item, index) => (
                        <li key={index} style={{ marginBottom: "5px" }}>
                          {item}
                        </li>
                      ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          <div>
            {product?.name === "Custom Product" && (
              <div className="order-design-upload">
                <label className="order-design-label">
                  Upload Order Design <span>(Optional)</span>
                </label>

                <label className="order-design-dropzone">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files[0];
                      if (file) {
                        setCustomOrderImage(file);
                        setIsDesignUploaded(false);
                        setCustomOrderImagePreview(URL.createObjectURL(file));
                      }
                    }}
                  />

                  {customOrderImagePreview ? (
                    <div className="selected-design">
                      <img
                        src={customOrderImagePreview}
                        alt="Selected Design"
                      />

                      <button
                        type="button"
                        className="remove-design-btn"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();

                          setCustomOrderImage(null);
                          setCustomOrderImagePreview("");
                          setUploadedDesignName("");
                          setIsDesignUploaded(false);
                        }}
                        title="Remove image"
                      >
                        ×
                      </button>

                      <div className="selected-design-info">
                        <span className="selected-design-name">
                          {customOrderImage?.name}
                        </span>
                        <span className="change-image-text">
                          Click to change image
                        </span>
                      </div>
                    </div>
                  ) : (
                    <>
                      <span className="upload-icon">
                        <i className="fa fa-cloud-upload" />
                      </span>
                      <span className="upload-text">Choose an image</span>
                    </>
                  )}
                </label>
                <div>
                  {customOrderImage && (
                    <button
                      type="button"
                      className="order-design-submit"
                      onClick={uploadOrderDesign}
                      disabled={loading}
                    >
                      {loading ? "Uploading..." : "Submit Design"}
                    </button>
                  )}
                  {product?.name === "Custom Product" &&
                    customOrderImagePreview &&
                    !isDesignUploaded &&
                    !loading && (
                      <p
                        style={{
                          color: "red",
                          marginTop: "5px",
                          fontSize: "13px",
                        }}
                      >
                        Please submit the design image before creating the
                        order.
                      </p>
                    )}
                </div>
              </div>
            )}
          </div>

          {message === "Customer exists." && (
            <div className="amount-box">
              <div className="city-box" style={{ flex: 1 }}>
                <label htmlFor="city">City *</label>
                <select
                  id="city"
                  value={city}
                  onChange={(e) => {
                    setCity(e.target.value);
                    setFormErrors((prev) => ({
                      ...prev,
                      city: "",
                    }));
                  }}
                  required
                  style={{
                    width: "100%",
                    padding: "10px",
                    borderRadius: "5px",
                    fontSize: "16px",
                    transition: "border-color 0.3s",
                  }}
                >
                  <option value="" style={{ color: "#aaa" }}>
                    Select City
                  </option>
                  <option value="Bangalore">Bangalore</option>
                  <option value="Delhi">Delhi</option>
                  <option value="Mumbai">Mumbai</option>
                  <option value="Hyderabad">Hyderabad</option>
                </select>
                {formErrors.city && (
                  <p style={{ color: "red", marginTop: "5px" }}>
                    {formErrors.city}
                  </p>
                )}
              </div>
              <div className="pincode-box" style={{ flex: 1 }}>
                <label htmlFor="pincode">Pincode *</label>
                <input
                  type="text"
                  id="pincode"
                  value={pincode}
                  style={{
                    padding: "11px",
                    borderRadius: "5px",
                    fontSize: "16px",
                    marginTop: "0px",
                    width: "100%",
                    boxSizing: "border-box",
                  }}
                  onChange={(e) => {
                    setPincode(e.target.value);
                    setFormErrors((prev) => ({
                      ...prev,
                      pincode: "",
                    }));
                  }}
                />

                {formErrors.pincode && (
                  <p style={{ color: "red", marginTop: "5px" }}>
                    {formErrors.pincode}
                  </p>
                )}
                <p
                  style={{
                    fontWeight: "bold",
                    marginTop: "5px",
                    marginBottom: "5px",
                    fontSize: "15px",
                    color: pincodeMessageColor,
                  }}
                >
                  {pincodeMessage}
                </p>
              </div>
            </div>
          )}

          {message === "Customer exists." ? (
            <div className="orderDeatils">
              <div className="amount-box">
                <div className="address-box">
                  <label htmlFor="address">Address*</label>
                  <textarea
                    type="text"
                    id="address"
                    value={address}
                    onChange={(e) => {
                      setAddress(e.target.value);
                      setFormErrors((prev) => ({
                        ...prev,
                        address: "",
                      }));
                    }}
                    placeholder="Address"
                    required
                  />
                  {formErrors.address && (
                    <p style={{ color: "red", marginTop: "5px" }}>
                      {formErrors.address}
                    </p>
                  )}
                </div>
                <div className="googleLocation-box">
                  <label htmlFor="googleLocation">Google Location</label>
                  <textarea
                    type="text"
                    id="googleLocation"
                    value={googleLocation}
                    onChange={(e) => setGoogleLocation(e.target.value)}
                    placeholder="googleLocation"
                  />
                </div>
              </div>

              <div className="">
                <label htmlFor="addOn">Add On</label>

                <div className="addon-form">
                  {products.map((p, index) => (
                    <div className="addon-row" key={index}>
                      <input
                        type="text"
                        className="addon-input name-input"
                        placeholder="Name"
                        value={p.name}
                        onChange={(e) =>
                          handleInputChange(index, "name", e.target.value)
                        }
                      />
                      <input
                        type="number"
                        className="addon-input price-input"
                        placeholder="Price"
                        value={p.price}
                        onChange={(e) =>
                          handleInputChange(index, "price", e.target.value)
                        }
                      />
                      <button
                        type="button"
                        className="add-new-btn"
                        onClick={addProduct}
                      >
                        Add
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="addon-heading">Select Addon Products</div>

              <div className="dropdown-container">
                <div className="addon-menu">
                  <div className="addon-grid">
                    {addonData &&
                      addonData.map((item) => {
                        const selected = selectedItems[item._id];

                        return (
                          <div className="item-row" key={item._id}>
                            <div className="left-section">
                              <input
                                type="checkbox"
                                checked={!!selected}
                                onChange={() => toggleItem(item._id)}
                                onClick={(e) => e.stopPropagation()}
                              />

                              <div
                                className="addon-product-clickable"
                                onClick={() => toggleItem(item._id)}
                              >
                                <img
                                  src={`${BASE_URL}/api/uploads/compressed_webp/${item.image}`}
                                  alt={item.title}
                                  className="addon-product-image"
                                />

                                <div className="addon-product-info">
                                  <div className="item-title">{item.title}</div>
                                  <div className="item-price">
                                    ₹{item.price}
                                  </div>
                                </div>
                              </div>
                            </div>

                            {selected && (
                              <div className="right-section">
                                <button
                                  type="button"
                                  onClick={() => changeQuantity(item._id, -1)}
                                  className="qty-btn"
                                >
                                  −
                                </button>

                                <span className="qty">{selected.quantity}</span>

                                <button
                                  type="button"
                                  onClick={() => changeQuantity(item._id, 1)}
                                  className="qty-btn"
                                >
                                  +
                                </button>

                                <div className="total-price">
                                  ₹{item.price * selected.quantity}
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                  </div>
                </div>
              </div>

              <div className="amount-box">
                <div>
                  <label htmlFor="totalamount">Total Amount*</label>
                  <input
                    type="text"
                    id="totalamount"
                    value={totalamount}
                    onChange={(e) => {
                      setTotalAmount(e.target.value);
                      setFormErrors((prev) => ({
                        ...prev,
                        totalamount: "",
                      }));
                    }}
                    placeholder="Total Amount"
                    required
                  />
                  {formErrors.totalamount && (
                    <p style={{ color: "red", marginTop: "5px" }}>
                      {formErrors.totalamount}
                    </p>
                  )}
                </div>
                <div>
                  <label htmlFor="discountamount">Discount Amount</label>
                  <input
                    type="text"
                    id="discountamount"
                    value={discountAmount}
                    onChange={(e) => setDiscountAmount(e.target.value)}
                    placeholder="Discount Amount"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="advanceamount">Advance Amount</label>
                  <input
                    type="text"
                    id="advanceamount"
                    value={advanceamount}
                    onChange={(e) => setAdvanceAmount(e.target.value)}
                    placeholder="Advance Amount"
                  />
                </div>
                <div>
                  <label htmlFor="balanceamount">Balance Amount</label>
                  <input
                    type="text"
                    id="balanceamount"
                    value={balanceamount}
                    placeholder="Balance Amount"
                    disabled
                  />
                </div>
              </div>

              <div className="amount-box">
                <div>
                  <label htmlFor="wonderlandevent">Wonderland Occasion</label>
                  <input
                    type="text"
                    id="wonderlandevent"
                    value={wonderlandevent}
                    onChange={(e) => setWonderlandEvent(e.target.value)}
                    placeholder="Wonderland Occasion"
                  />
                </div>
                <div className="event-box" style={{ flex: 1 }}>
                  <label htmlFor="pincode">Add Event</label>
                  <SearchWithDropDown
                    options={eventList}
                    selectedValue={selectedEvent}
                    onChange={(val) => setSelectedEvent(val)}
                    placeholder="Search event..."
                  />
                </div>
              </div>

              <div className="checkoutInputType border-1 rounded-4 ">
                <h4 className="comments-heading">
                  Share your comments (if any)
                </h4>
                <div className="addon-form">
                  {commentFields.map((field, index) => (
                    <div key={index} className="comment-container">
                      <input
                        style={{ marginBottom: "8px" }}
                        className="comment-input"
                        value={comment.split("\n")[index] || ""}
                        onChange={(e) => handleComment(index, e.target.value)}
                        cols={90}
                        rows={4}
                        placeholder="Enter your comment."
                      />

                      <button
                        style={{ marginBottom: "8px" }}
                        type="button"
                        className="add-new-btn"
                        onClick={addCommentField}
                      >
                        Add New
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {product?.name === "Custom Product" && (
                <div className="checkoutInputType border-1 rounded-4">
                  <h4 className="comments-heading">Add Inclusion</h4>
                  <div className="addon-form">
                    {inclusionFields.map((field, index) => (
                      <div key={index} className="comment-container">
                        <input
                          style={{ marginBottom: "8px" }}
                          className="comment-input"
                          value={customInclusion[index] || ""}
                          onChange={(e) =>
                            handleInclusionChange(index, e.target.value)
                          }
                          placeholder="Enter your inclusion."
                        />

                        <button
                          style={{ marginBottom: "8px" }}
                          type="button"
                          className="add-new-btn"
                          onClick={addInclusionField}
                        >
                          Add New
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="createOrderBtn-container">
                <div style={{ flex: "1" }}>
                  {!isOrderCreated && (
                    <button
                      className="createOrder-btn"
                      type="button"
                      onClick={handleSubmit}
                      disabled={
                        lloading ||
                        loading ||
                        (product?.name === "Custom Product" &&
                          customOrderImagePreview &&
                          !isDesignUploaded)
                      }
                    >
                      {lloading ? "Creating Order..." : "Create Order"}
                    </button>
                  )}
                </div>
                <div style={{ flex: "1" }}>
                  {!isOrderCreated && (
                    <button
                      className="createOrder-btn"
                      type="button"
                      onClick={(e) => {
                        handleSubmit(e, true);
                      }}
                      disabled={
                        lloading ||
                        loading ||
                        (product?.name === "Custom Product" &&
                          customOrderImagePreview &&
                          !isDesignUploaded)
                      }
                    >
                      {lloading
                        ? "Creating Emergency Order..."
                        : "Create Emergency Order"}
                    </button>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <>
              {lloading && <div className="loader">Loading...</div>}
              {showPopup && (
                <div className="popup">
                  <h2>Add New Customer</h2>
                  <label>
                    Name:
                    <input
                      type="text"
                      value={newCustomerName}
                      onChange={(e) => setNewCustomerName(e.target.value)}
                    />
                  </label>
                  <br />
                  <label>
                    Phone:
                    <input
                      type="text"
                      id="customerNumber"
                      value={newCustomerPhone}
                      onInput={(e) =>
                        setNewCustomerPhone(e.target.value.replace(/\D/g, ""))
                      }
                      placeholder="Customer Number"
                      required
                      maxLength={10}
                      pattern="\d{10}"
                      inputMode="numeric"
                    />
                  </label>
                  <br />
                  <button onClick={handleAddCustomer}>Add Customer</button>
                  <button onClick={() => setShowPopup(false)}>Cancel</button>
                </div>
              )}
            </>
          )}
        </form>

        {eventResponse?._id && (
          <p
            className="message"
            style={{
              color: messageColor,
              textAlign: "center",
              marginTop: "15px",
            }}
          >
            Invite Link Admin :{" "}
            <a
              target="_blank"
              rel="noreferrer"
              href={`https://horaservices.com/wonderland/invite?eventid=${eventResponse?._id}&frompanel=true`}
            >{`https://horaservices.com/wonderland/invite?eventid=${eventResponse?._id}&frompanel=true`}</a>
          </p>
        )}
        {eventResponse?._id && (
          <p
            className="message"
            style={{
              color: messageColor,
              textAlign: "center",
              marginTop: "15px",
            }}
          >
            Invite Link To Share :{" "}
            <a
              target="_blank"
              rel="noreferrer"
              href={`https://horaservices.com/wonderland/invite?eventid=${eventResponse?._id}`}
            >{`https://horaservices.com/wonderland/invite?eventid=${eventResponse?._id}`}</a>
          </p>
        )}
      </div>

      {/* RIGHT SIDEBAR: ORDER SUMMARY */}
      {product && (
        <div className="createDecor-container order-summary-container">
          <div className="summary-header">
            <h2 className="createOrder pageHeading">Order Summary</h2>
          </div>

          <div className="summary-product">
            <div style={{ marginBottom: "8px" }}>
              Product URL:{" "}
              <a
                href={product?.productUrl || "#"}
                target="_blank"
                rel="noopener noreferrer"
              >
                {product?.productUrl || "N/A"}
              </a>
            </div>

            {(() => {
              const resolvedMedia = getPrimaryProductMedia(
                product,
                uploadedDesignName
              );
              const encodedUrl = resolvedMedia.url
                ? encodeURI(resolvedMedia.url)
                : "";

              return (
                <div style={{ marginBottom: "8px" }}>
                  {resolvedMedia.isVideo
                    ? "Product Video Url: "
                    : "Product Image Url: "}
                  <a
                    href={encodedUrl || "#"}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {encodedUrl || "N/A"}
                  </a>
                </div>
              );
            })()}
            <div>
              <div> Product Name: {product?.name || ""}</div>
              <div> Product Price: ₹{product?.price || 0}</div>
            </div>
          </div>

          <div className="summary-divider" />

          {/* Customer Details */}
          <div className="summary-section">
            <h4>Customer Details: </h4>
            <div className="summary-row">
              <span>Contact Number: </span>
              <span>{customerNumber || "—"}</span>
            </div>
            <div className="summary-row">
              <span>Order Taken By: </span>
              <span>{orderTakenBy || "—"}</span>
            </div>
          </div>

          {/* Event Details */}
          <div className="summary-section">
            <h4>Event Details : </h4>
            <div className="summary-row">
              <span>Event Name : </span>
              <span>{wonderlandevent || selectedEvent || "—"}</span>
            </div>
            <div className="summary-row">
              <span>City : </span>
              <span>{city || "—"}</span>
            </div>
            <div className="summary-row">
              <span>Pincode : </span>
              <span>{pincode || "—"}</span>
            </div>
            <div className="summary-row">
              <span>Date : </span>
              <span>{date || "—"}</span>
            </div>
            <div className="summary-row">
              <span>Time Slot : </span>
              <span>{timeSlot?.label || "—"}</span>
            </div>
            <div className="summary-row summary-column">
              <span>Address : </span>
              <span>{address || "—"}</span>
            </div>
            <div className="summary-row summary-column">
              <span>Google Location : </span>
              <span>{googleLocation || "—"}</span>
            </div>
          </div>

          {/* Selected Addons */}
          {(Object.keys(selectedItems || {}).length > 0 ||
            products?.some((item) => item.name)) && (
            <div className="summary-section">
              <h4>Add-ons :</h4>
              <ul style={{ margin: 0, paddingLeft: "20px" }}>
                {Object.keys(selectedItems || {}).map((id) => {
                  const item = addonData?.find(
                    (i) => String(i._id) === String(id)
                  );
                  if (!item) return null;

                  const quantity = selectedItems[id]?.quantity || 1;
                  return (
                    <li key={`selected-${id}`} style={{ marginBottom: "8px" }}>
                      <div>
                        <span>{item.title}</span>
                      </div>
                      <small>
                        ₹{item.price} × {quantity} = ₹{item.price * quantity}
                      </small>
                    </li>
                  );
                })}

                {products
                  ?.filter((item) => item.name)
                  .map((item, index) => (
                    <li key={`manual-${index}`} style={{ marginBottom: "8px" }}>
                      <div>
                        <span>{item.name}</span>
                      </div>
                      <small>
                        ₹{item.price || 0} × 1 = ₹{item.price || 0}
                      </small>
                    </li>
                  ))}
              </ul>
            </div>
          )}

          {/* Inclusions & Original vs Updated Diff */}
          {(orderInclusions.length > 0 || product?.inclusion?.length > 0) && (
            <div className="summary-section">
              <h4>Inclusions :</h4>

              {orderInclusions.length > 0 ? (
                <div className="summary-inclusions">
                  {orderInclusions.map((curr, idx) => {
                    const orig = originalOrderInclusions[idx];
                    const origText = (
                      orig?.previewText || buildInclusionLineText(orig || {})
                    ).trim();
                    const currText = (
                      curr.previewText || buildInclusionLineText(curr)
                    ).trim();
                    const isChanged = orig && origText !== currText;
                    const itemDiff = orig
                      ? Number(
                          (
                            (Number(curr.price) || 0) -
                            (Number(orig.price) || 0)
                          ).toFixed(2)
                        )
                      : 0;

                    return (
                      <div
                        key={curr.id || idx}
                        style={{
                          marginBottom: "6px",
                          padding: isChanged ? "6px 8px" : "2px 0",
                          borderRadius: "4px",
                          backgroundColor: isChanged ? "#fcf4fb" : "transparent",
                          borderLeft: isChanged
                            ? "3px solid #924286"
                            : "none",
                        }}
                      >
                        <div>- {currText}</div>
                        {isChanged && (
                          <div
                            style={{
                              fontSize: "12px",
                              color: "#733069",
                              marginLeft: "10px",
                            }}
                          >
                            Changed from: <em>{origText}</em> (
                            {itemDiff > 0 ? "+" : ""}₹{itemDiff})
                          </div>
                        )}
                      </div>
                    );
                  })}

                  {inclusionChangesList.length > 0 && (
                    <div
                      style={{
                        marginTop: "8px",
                        padding: "6px 8px",
                        backgroundColor: "#f7eaf5",
                        borderRadius: "4px",
                        fontWeight: 700,
                        fontSize: "13px",
                        color: "#733069",
                      }}
                    >
                      Inclusion Modification Price Impact:{" "}
                      {totalInclusionPriceDiff > 0 ? "+" : ""}₹
                      {totalInclusionPriceDiff}
                    </div>
                  )}
                </div>
              ) : (
                <div className="summary-inclusions">
                  {product.inclusion.map((item, index) => (
                    <div
                      key={index}
                      dangerouslySetInnerHTML={{
                        __html: item,
                      }}
                    />
                  ))}
                </div>
              )}

              {customInclusion
                ?.filter((item) => item.trim() !== "")
                .map((item, index) => (
                  <div
                    key={`custom-inclusion-${index}`}
                    style={{ marginTop: "6px" }}
                  >
                    - {item}
                  </div>
                ))}
            </div>
          )}

          {/* Comment */}
          {comment && (
            <div className="summary-section">
              <h4>Comments :</h4>
              <ul style={{ margin: 0, paddingLeft: "22px" }}>
                {comment
                  .split("\n")
                  .filter((item) => item.trim())
                  .map((item, index) => (
                    <li key={index} style={{ marginBottom: "6px" }}>
                      {item}
                    </li>
                  ))}
              </ul>
            </div>
          )}

          {/* Amount Summary */}
          <div className="summary-amount">
            <h4>Amount Details</h4>

            <div className="amount-summary-row">
              <span>Total Amount :</span>
              <span>₹{totalamount || 0}</span>
            </div>

            {inclusionChangesList.length > 0 && (
              <div
                className="amount-summary-row"
                style={{ color: "#733069", fontWeight: 600 }}
              >
                <span>Inclusion Change Diff :</span>
                <span>
                  {totalInclusionPriceDiff > 0 ? "+" : ""}₹
                  {totalInclusionPriceDiff}
                </span>
              </div>
            )}

            <div className="amount-summary-row">
              <span>Advance Amount :</span>
              <span>₹{advanceamount || 0}</span>
            </div>

            <div className="amount-summary-row balance-row">
              <span>Balance Amount :</span>
              <span>₹{balanceamount || 0}</span>
            </div>

            {message === "Customer exists." && (
              <button
                type="button"
                onClick={copyOrderSummary}
                style={style.buttonPrimary}
              >
                Copy Order Summary(For Customer)
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

const style = {
  buttonPrimary: {
    padding: "10px 20px",
    backgroundColor: "#9252AA",
    color: "#fff",
    border: "none",
    borderRadius: "5px",
    cursor: "pointer",
    marginTop: "10px",
    width: "100%",
  },
};

export default AddDecOrder;