"use client";
import React, { useState, useEffect } from "react";
import Select from "react-select";
import "react-datepicker/dist/react-datepicker.css";
import "../decoration-createorder/createorder.css";
import axios from "axios";
import {
  BASE_URL,
  CONFIRM_ORDER_ENDPOINT,
  SAVE_LOCATION_ENDPOINT,
  // GET_PHOTOGRAPHY_BY_NAME,
  ADMIN_USER_LIST,
  ADMIN_USER_SIGNUP,
  API_SUCCESS_CODE,
  PRODUCT_MEAL_TYPE,
  CREATE_WONDERLAND_EVENT,
} from "../../../utils/apiconstant";
import { timeSlotOptions } from "../../../utils/timeSlots";
import { pincodes } from "../../../utils/pincodes";
import SearchWithDropDown from "../../component/SearchWithDropDown";
import { eventList } from "../../../constants/eventList";
import { formatDate } from "../../../utils/formateDate";
import { getCities } from "../../../services/cities";

const AddPhotoOrder = () => {
  const [selectedTag, setSelectedTag] = useState("");
  const [products, setProducts] = useState([]);
  const [selectedEvent, setSelectedEvent] = useState("");
  const [isLoadingProducts, setIsLoadingProducts] = useState(false);
  const [dishName, setDishName] = useState("");
  const [category, setCategory] = useState("");
  const [inclusion, setInclusion] = useState("");
  const [date, setDate] = useState("");
  const [customerNumber, setCustomerNumber] = useState("");
  const [address, setAddress] = useState("");
  const [googleLocation, setGoogleLocation] = useState("");
  const [timeSlot, setTimeSlot] = useState("");
  const [city, setCity] = useState("");
  const [pincode, setPincode] = useState("");
  const [product, setProduct] = useState(null);
  const [showProductDetails, setShowProductDetails] = useState(false);
  const [pincodeMessage, setPincodeMessage] = useState("");
  const [pincodeMessageColor, setPincodeMessageColor] = useState("");
  const [totalamount, setTotalAmount] = useState("");
  const [advanceamount, setAdvanceAmount] = useState("");
  const [balanceamount, setBalanceAmount] = useState("");
  const [orderTakenBy, setOrderTakenBy] = useState("");
  const [mealProductTypes, setMealProductTypes] = useState([]);
  const [comment, setComment] = useState("");
  const [commentFields, setCommentFields] = useState([0]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [messageColor, setMessageColor] = useState("");
  const [selectedItems, setSelectedItems] = useState({});
  const [teams, setTeams] = useState([]);
  const [customerId, setCustomerId] = useState(null);
  const [formErrors, setFormErrors] = useState({});

  const [showPopup, setShowPopup] = useState(false);
  const [newCustomerName, setNewCustomerName] = useState("");
  const [newCustomerPhone, setNewCustomerPhone] = useState("");
  const [lloading, setlLoading] = useState(false);
  const [showButton, setShowButton] = useState(false);

  const [selectedAddOns, setSelectedAddOns] = useState([]);
  const [addOnProducts, setAddOnProducts] = useState([]);
  const [addonIds, setAddonIds] = useState([]);
  const [themeIds, setThemeIds] = useState([]);
  const [themeProducts, setThemeProducts] = useState([]);
  const [selectedTheme, setSelectedTheme] = useState([]);
  const [selectedThemeItems, setSelectedThemeItems] = useState({});

  // const [addOnsTotalPrice, setAddOnsTotalPrice] = useState(0);

  // Wonderland Event states
  const [wonderlandevent, setWonderlandEvent] = useState("");
  const [eventResponse, setEventResponse] = useState({});
  console.log(
    "%c [ eventResponse ]",
    "font-size:13px; background:pink; color:#bf2c9f;",
    eventResponse,
  );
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

    const [cities, setCities] = useState([]);
  
    useEffect(() => {
      const fetchCities = async () => {
        try {
          const data = await getCities();
          setCities(data);
        } catch (error) {
          console.error(error);
        }
      };
  
      fetchCities();
    }, []);
  

  const createWonderlandEvent = async (orderId) => {
    try {
      const response = await axios.post(
        `${BASE_URL}${CREATE_WONDERLAND_EVENT}`,
        {
          ...eventFormData,
          orderId,
        },
      );
      if (response.status === 200 || response.status === 201) {
        setEventResponse(response?.data?.data);
      }
    } catch (error) {
      console.error("Error creating wonderland event:", error);
      alert("There was an error creating wonderland event.");
    }
  };

  console.log(
    "%c [ eventFormData ]",
    "font-size:13px; background:pink; color:#bf2c9f;",
    eventFormData,
  );

  const handleComment = (index, value) => {
    const lines = comment.split("\n");
    lines[index] = value;
    setComment(lines.join("\n"));
  };

  const addCommentField = () => {
    setCommentFields([...commentFields, commentFields.length]);
  };


  useEffect(() => {
    if (!addonIds || addonIds.length === 0) return; // wait until addonIds is available

    const getAddons = async () => {
      try {
        const query = new URLSearchParams();
        addonIds.forEach(id => {
          if (id) query.append("ids", id);
        });

        if ([...query].length === 0) return; // no valid IDs

        const url = `${BASE_URL}/api/addon/get?${query.toString()}`;
        const response = await fetch(url);
        const data = await response.json();

        if (!response.ok || data.error) {
          throw new Error(data.message || "Failed to fetch addons");
        }

        setAddOnProducts(data.data || []);
      } catch (error) {
        console.error("Error fetching addons:", error);
      }
    };

    getAddons();
  }, [addonIds]);

  useEffect(() => {
    if (!themeIds || themeIds.length === 0) return; 

    const getThemes = async () => {
      try {
        const query = new URLSearchParams();
        themeIds.forEach(id => {
          if (id) query.append("ids", id);
        });

        if ([...query].length === 0) return; // no valid IDs

        const url = `${BASE_URL}/api/photography-theme/get?${query.toString()}`;
        const response = await fetch(url);
        const data = await response.json();

        if (!response.ok || data.error) {
          throw new Error(data.message || "Failed to fetch addons");
        }

        setThemeProducts(data.data || []);
      } catch (error) {
        console.error("Error fetching addons:", error);
      }
    };

    getThemes();
  }, [themeIds]);

  useEffect(() => {
    if (selectedTag) {
      const fetchProductsByTag = async () => {
        setIsLoadingProducts(true);
        try {
          const url = `${BASE_URL}/api/photography/searchByTag/${selectedTag}`;
          const response = await axios.get(url);

          if (response.data?.data?.length > 0) {
            setProducts(response.data.data);
          } else {
            setProducts([]);
          }
        } catch (error) {
          console.error("Error fetching products:", error);
          setProducts([]);
        } finally {
          setIsLoadingProducts(false);
        }
      };

      fetchProductsByTag();
    } else {
      setProducts([]);
    }
  }, [selectedTag]);

  useEffect(() => {
    fetchOptions(BASE_URL + PRODUCT_MEAL_TYPE, setMealProductTypes, {
      per_page: "500",
    });
  }, []);

  const fetchOptions = async (url, setter, body) => {
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await response.json();
      if (data.error === false && data.data) {
        setter(data.data.meal || []);
      }
    } catch (error) {
      console.error("Error fetching data:", error);
    }
  };

  // Handle product selection and fetch details
  useEffect(() => {
    if (dishName && products.length > 0) {
      const selectedProduct = products.find(
        (product) => product.name === dishName,
      );

      if (selectedProduct) {
        console.log(selectedProduct, "productdata");
        setProduct(selectedProduct);
        setAddonIds(selectedProduct.addons || []);
        setThemeIds(selectedProduct.ThemesId || []);
        setCategory(selectedProduct.price);

        const inclusions =
          selectedProduct?.inclusion?.length > 0
            ? selectedProduct.inclusion[0].split(/<\/div><div>/).map((item) =>
                item
                  .replace(/<\/?div>/g, "")
                  .replace(/<\/?span>/g, "")
                  .replace(/<br\s*\/?>/g, "")
                  .trim(),
              )
            : [];

        setInclusion(inclusions);
        setShowProductDetails(true);
      } else {
        setShowProductDetails(false);
        setProduct(null);
      }
    } else {
      setShowProductDetails(false);
      setProduct(null);
    }
  }, [dishName, products]);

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
                    throw new Error(
                        result.message || "Failed to fetch teams"
                    );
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

  // const handleCheckCustomer = async (e) => {
  //   e.preventDefault();
  //   setMessage("");
  //   setLoading(true);

  //   try {
  //     const response = await axios.post(`${BASE_URL}${ADMIN_USER_LIST}`, {
  //       phone: customerNumber,
  //         per_page: 1,
  //         role: "customer",
  //     });

  //     const users = response?.data?.data?.users;

  //     if (Array.isArray(users)) {
  //       const customer = users.find((user) => user.phone === customerNumber);
  //       console.log(customer, "customer");
  //       setCustomerId(customer);
  //       if (customer) {
  //         setMessage("Customer exists.");
  //         setMessageColor("green");
  //         setShowButton(true);
  //       } else {
  //         setMessage("Customer does not exist.");
  //         setMessageColor("red");
  //         setShowPopup(true);
  //         setShowButton(false);
  //       }
  //     } else {
  //       setMessage("No users found in the response.");
  //       setShowButton(false);
  //     }
  //   } catch (err) {
  //     setMessage("An error occurred while checking the customer.");
  //     console.error(err);
  //     setShowButton(false);
  //   } finally {
  //     setLoading(false);
  //   }
  // };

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

      console.log("API response:", response?.data);

      const users = response?.data?.data?.users;

      if (Array.isArray(users) && users.length > 0) {
        const customer = users.find((user) => user.phone === customerNumber);

        console.log("Matched customer:", customer);

        if (customer) {
          setMessage("Customer exists.");
          setMessageColor("green");
          setShowButton(true);
          setShowPopup(false);
          setCustomerId(customer);
        } else {
          // User list returned but phone not matched
          setMessage("Customer does not exist.");
          setMessageColor("red");
          setShowPopup(true);
          setShowButton(false);
          setCustomerId(null);
        }
      } else {
        // Users array is empty or undefined
        setMessage("Customer does not exist.");
        setMessageColor("red");
        setShowPopup(true);
        setShowButton(false);
        setCustomerId(null);
      }
    } catch (err) {
      console.error("API error:", err);

      // Try to get backend message
      const apiMessage =
        err?.response?.data?.message ||
        "An error occurred while checking the customer.";

      setMessage(apiMessage);
      setMessageColor("red");
      setShowPopup(true); // ✅ always show popup on error
      setShowButton(false);
      setCustomerId(null);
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
    console.log(requestData, "requestion data");
    try {
      const response = await axios.post(
        `${BASE_URL}${ADMIN_USER_SIGNUP}`,
        requestData,
      );

      setCustomerId(response.data.dataToSave);
      setMessage("Customer successfully added.");
      window.location.reload();
      setMessageColor("green");
      setShowPopup(false);
      setShowButton(true);
    } catch (err) {
      console.error("Error adding customer:", err);
      setMessage("Failed to add customer.");
      setMessageColor("red");
    }
  };

  useEffect(() => {
    console.log("showButton state updated:", showButton);
  }, [showButton]);

  // const handleContinueClick = () => {
  //   setIsContinueClicked(true);
  // };

  const saveAddress = async () => {
    try {
      const url = BASE_URL + SAVE_LOCATION_ENDPOINT;

      const address2 = address;
      console.log(address2, "address2");
      const requestDataa = {
        address1: address2,
        address2: googleLocation,
        locality: city,
        city: city,
        userId: customerId,
      };

      console.log(requestDataa, "requestdataa");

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

  const handleSubmit = async (e,isEmergency = false) => {
    e.preventDefault();

      const errors = {};

      if (!selectedTag) {
        errors.selectedTag = "Please select photography category";
      }

      if (!dishName || !product) {
        errors.dishName = "Please select a product";
      }

      if (!customerNumber || customerNumber.length !== 10) {
        errors.customerNumber = "Please enter 10 digit customer number";
      }

      if (!orderTakenBy) {
        errors.orderTakenBy = "Please select order taken by";
      }

      if (!city) {
        errors.city = "Please select city";
      }

      if (!pincode.trim()) {
        errors.pincode = "Please enter pincode";
      }

      if (!date) {
        errors.date = "Please select date";
      }

      if (!timeSlot) {
        errors.timeSlot = "Please select time slot";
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
    const formattedDate = date ? formatDate(date) : null;

    const addressID = await saveAddress();

    if (!addressID) {
      console.error("Address ID is missing");
      return;
    }

    const add_on = Object.keys(selectedItems).map((id) => {

      const item = addOnProducts.find((i) => i._id === id);

      if (!item) return null;

      return {
        ...item,
        quantity: selectedItems[id]?.quantity || 1,
        totalPrice: item.price * (selectedItems[id]?.quantity || 1)
      };

    }).filter(Boolean);

    const themes = Object.keys(selectedThemeItems).map((id) => {

      const item = themeProducts.find((i) => i._id === id);

      if (!item) return null;

      return {
        ...item,
      };

    }).filter(Boolean);

    const requestData = {
      add_on: add_on,
      themes: themes,
      inclusion: inclusion,
      selecteditems: dishName,
      phone_no: customerNumber,
      toId: "",
      order_time: timeSlot.value,
      no_of_people: 0,
      type: 8,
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
      items: [product?._id],
      decoration_comments: comment,
      status: isEmergency ? 0 : 1, 
      balance_amount: balanceamount,
      order_taken_by: orderTakenBy,
      eventName: selectedEvent,
      isPaymentDone: !isEmergency,
      isEmergencyOrder: isEmergency,
      order_status: isEmergency ? 7 : 0,
    };

    try {
      const response = await axios.post(
        `${BASE_URL}${CONFIRM_ORDER_ENDPOINT}`,
        requestData,
      );
      if (response.status === 200 || response.status === 201) {
        if (wonderlandevent) {
          createWonderlandEvent(response.data.data.order_id);
        }
      }
      alert("Order created successfully:", response.data);
    } catch (error) {
      console.error("Error creating order:", error);
      alert("There was an error creating the order. Please try again.");
    } finally {
      setlLoading(false);
    }
  };

  useEffect(() => {
    const balance = totalamount - advanceamount;
    setBalanceAmount(balance);
  }, [totalamount, advanceamount]);

  const convertToISO = (date) => {
    if (!date) return "";
    return new Date(`${date}T00:00:00.000Z`).toISOString();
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
  }, [customerId, wonderlandevent, date, address, googleLocation]);

  const copyOrderSummary = () => {
    // Selected Add-ons
    const addons = selectedAddOns.length > 0
      ? selectedAddOns.map((item, index) => {
        const quantity = selectedItems[item._id]?.quantity || 1;
        const price = Number(item.price) || 0;
        const totalPrice = price * quantity;

        return `${index + 1}. ${item.title}: ₹${price} × ${quantity} = ₹${totalPrice}`;
      }).join("\n")
      : "None";

    // Selected Themes
    const themes = selectedTheme.length > 0
      ? selectedTheme.map((item, index) =>
        `${index + 1}. ${item.title}`
      ).join("\n")
      : "None";

    // Product Inclusions
    const inclusions = inclusion.length > 0
      ? inclusion.map((item, index) => `${index + 1}. ${item}`).join("\n")
      : "None";

    const orderSummary = `
*Photography Order Details*

Date: ${date}
Time Slot: ${timeSlot?.label || ""}
Contact Number: ${customerNumber}
Address: ${address}
Google Map Location: ${googleLocation}

Total Amount: ₹${totalamount || "N/A"}
Advance Amount: ₹${advanceamount || "N/A"}
Balance Amount: ₹${balanceamount || "N/A"}

Product URL: ${product?.productUrl || "N/A"}
Product Name: ${dishName}

*Add-On Items:*
${addons}

*Selected Themes:*
${themes}

*Product Inclusions:*
${inclusions}

Event: ${wonderlandevent || selectedEvent || "N/A"}

*Comments:*
${
      comment
        ?.split("\n")
        .filter((item) => item.trim())
        .map((item, index) => `${index + 1}. ${item}`)
        .join("\n") || "None"
}
Order Taken By: ${orderTakenBy}
`;

    navigator.clipboard.writeText(orderSummary.trim())
      .then(() => alert("Order Summary copied to clipboard!"))
      .catch((err) => {
        console.error("Copy failed:", err);
        alert("Failed to copy order summary");
      });
  };


// Handle add-on selection
const handleAddOnChange = (addOn, isChecked) => {
  // selectedAddOns update
  setSelectedAddOns(prev => {
    if (isChecked) {
      return [...prev, addOn];
    } else {
      return prev.filter(item => item._id !== addOn._id);
    }
  });

  setSelectedItems(prev => {
    const updated = { ...prev };

    if (isChecked) {
      updated[addOn._id] = { quantity: 1 };
    } else {
      delete updated[addOn._id];
    }

    return updated;
  });
};


  const handleThemeChange = (theme, isChecked) => {
    setSelectedTheme(prev => {
      if (isChecked) {
        return [...prev, theme];
      } else {
        return prev.filter(item => item._id !== theme._id);
      }
    });

    setSelectedThemeItems(prev => {
      const updated = { ...prev };

      if (isChecked) {
        updated[theme._id] = { quantity: 1 };
      } else {
        delete updated[theme._id];
      }

      return updated;
    });
  };



const changeQuantity = (id, delta) => {
  setSelectedItems((prev) => {
    const qty = prev[id]?.quantity || 1;
    const newQty = Math.max(1, qty + delta);
    return {
      ...prev,
      [id]: { quantity: newQty }
    };
  });
};


  return (
    <div style={{ display: "flex", gap: "10px" }}>
      <div className="createDecor-container">
        <h2 className="createOrder pageHeading">Create Photography Order</h2>
        <form className="" onSubmit={handleSubmit}>
          <div className="category-product-row">
            <div>
              {/* Tag Selection */}
              <label htmlFor="tagSelect">Select Category *</label>
              {/* <select
          id="tagSelect"
          value={selectedTag}
          onChange={(e) => {
            setSelectedTag(e.target.value);
            setDishName(""); // Reset product selection when tag changes
            setShowProductDetails(false);
            setIsFetched(false);
          }}
          required
          style={{
            width: "100%",
            padding: "10px",
            borderRadius: "5px",
            fontSize: "16px",
            marginBottom: "10px",
            border: "1px solid #ccc"
          }}
        >
          <option value="">Select a category</option>
          {Object.keys(tagIds).map((tag) => (
            <option key={tag} value={tag}>
              {tag.charAt(0).toUpperCase() + tag.slice(1)}
            </option>
          ))}
        </select> */}

              <select
                id="tagSelect"
                value={selectedTag}
                onChange={(e) => {
                const value = e.target.value;
                setSelectedTag(value);
                setDishName("");
                setShowProductDetails(false);
                if (value) {
                setFormErrors((prev) => ({
                ...prev,
                selectedTag: "",
              }));
              }
              }}
                required
                style={{
                  width: "100%",
                  padding: "10px",
                  borderRadius: "5px",
                  fontSize: "16px",
                  marginBottom: "10px",
                  border: "1px solid #ccc",
                }}
              >
                <option value="">Select Photography Category</option>

                {mealProductTypes
                  .filter((type) =>
                    type.configurationId?.some(
                      (config) => config.name === "Photography",
                    ),
                  )
                  .map((type) => (
                    <option key={type._id} value={type._id}>
                      {type.name}
                    </option>
                  ))}
              </select>
              {formErrors.selectedTag && (
                <p style={{ color: "red", marginTop: "5px" }}>
                  {formErrors.selectedTag}
                </p>
              )}

              {isLoadingProducts && <p>Loading products...</p>}
            </div>
            <div>
              {/* Product Selection */}
              {products.length > 0 && (
                <>
                  <label htmlFor="productSelect">Select Product *</label>
                  <select
                    id="productSelect"
                    value={dishName}
                    onChange={(e) => {
                  const value = e.target.value;
                  setDishName(value);
                  if (value) {
                    setFormErrors((prev) => ({
                      ...prev,
                      dishName: "",
                    }));
                  }
                }}
                    required
                    style={{
                      width: "100%",
                      padding: "10px",
                      borderRadius: "5px",
                      fontSize: "16px",
                      marginBottom: "10px",
                      border: "1px solid #ccc",
                    }}
                  >
                    <option value="">Select a product</option>
                    {products.map((product) => (
                      <option key={product._id} value={product.name}>
                        {product.name}
                      </option>
                    ))}
                  </select>
                  {formErrors.dishName && (
                  <p style={{ color: "red", marginTop: "5px" }}>
                    {formErrors.dishName}
                  </p>
                )}
                </>
              )}
            </div>
          </div>

          <div className="">
            {showProductDetails && product && (
              <>
                <div className="category-product-row">
                  <div>
                    <label htmlFor="category">Product Price</label>
                    <input
                      type="text"
                      id="category"
                      value={category}
                      readOnly
                    />
                  </div>

                  <div>
                    <label htmlFor="customerNumber">Customer Number*</label>
                    <input
                      type="text"
                      id="customerNumber"
                      value={customerNumber}
                      onInput={(e) => {
                      const value = e.target.value.replace(/\D/g, "");
                      setCustomerNumber(value);
                      if (value.length === 10) {
                        setFormErrors((prev) => ({
                        ...prev,
                        customerNumber: "",
                      }));
                    }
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
                    {message !== "Customer exists." && (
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
                    )}
                  </div>
                  {message == "Customer exists." && (
                    <div>
                      <label htmlFor="orderTakenBy">Order Taken By*</label>

                      <SearchWithDropDown
                        options={teams?.map((team) => team.name) || []}
                        selectedValue={orderTakenBy}
                        onChange={(value) => {
                        setOrderTakenBy(value);
                        if (value) {
                        setFormErrors((prev) => ({
                        ...prev,
                        orderTakenBy: "",
                      }));
                    }
                  }}
                        placeholder="Search Team..."
                      />
                      {formErrors.orderTakenBy && (
                      <p style={{ color: "red", marginTop: "5px" }}>
                       {formErrors.orderTakenBy}
                      </p>
                    )}
                    </div>
                  )}
                </div>
                {message == "Customer exists." && (
                  <div
                    className="ProductInclusions"
                    style={{
                      border: "1px solid #ccc",
                      marginTop: "15px",
                      padding: "10px",
                      borderRadius: "6px",
                    }}
                  >
                    <label htmlFor="productid">Product Inclusions:</label>
                    <ul style={{ listStyle: "disc", paddingLeft: "10px" }}>
                      {inclusion.length > 0 ? (
                        inclusion.map((item, index) => (
                          <li key={index}>{item}</li>
                        ))
                      ) : (
                        <li>No inclusions available</li>
                      )}
                    </ul>
                  </div>
                )}
                {/* customer check  */}

                {message == "Customer exists." && (
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "2%",
                    }}
                  >
                    <div className="city-box" style={{ flex: 1 }}>
                      <label
                        htmlFor="city"
                        style={{
                          marginTop: "0px",
                          marginBottom: "5px",
                          display: "block",
                        }}
                      >
                        City *
                      </label>
                      <select
                        id="city"
                        value={city}
                        onChange={(e) => {
                        const value = e.target.value;
                        setCity(value);
                        if (value) {
                        setFormErrors((prev) => ({
                         ...prev,
                         city: "",
                       }));
                     }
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
                        {cities.map((item) => (
                          <option key={item.value} value={item.value}>
                            {item.label}
                          </option>
                        ))}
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
                        onChange={(e) => {
                  const value = e.target.value;
                  setPincode(value);
                  if (value.trim()) {
                    setFormErrors((prev) => ({
                      ...prev,
                      pincode: "",
                    }));
                  }
                }}
                        style={{
                          padding: "11px",
                          borderRadius: "5px",
                          fontSize: "16px",
                          width: "100%",
                          marginTop: "0px",
                          boxSizing: "border-box",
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
                          fontSize: "15px",
                          color: pincodeMessageColor,
                          margin: "0px",
                        }}
                      >
                        {pincodeMessage}
                      </p>
                    </div>
                  </div>
                )}
              </>
            )}
            {message === "Customer exists." ? (
              <div className="orderDeatils">
                <div
                  className="amount-box"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "2%",
                  }}
                >
                  <div>
                    <label htmlFor="date">Date *</label>
                    <input
                      type="date"
                      id="date"
                      value={date}
                      onChange={(e) => {
                  const value = e.target.value;
                  setDate(value);
                  if (value) {
                    setFormErrors((prev) => ({
                      ...prev,
                      date: "",
                    }));
                  }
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
                        marginBottom: "10px",
                        display: "block",
                      }}
                    >
                      Time Slot*
                    </label>
                    <Select
                      options={timeSlotOptions}
                      value={timeSlot}
                      onChange={(selectedOption) => {
                  setTimeSlot(selectedOption);

                  if (selectedOption) {
                    setFormErrors((prev) => ({
                      ...prev,
                      timeSlot: "",
                    }));
                  }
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
                <div className="address-row">
                  <div>
                    <label htmlFor="address">Address*</label>
                    <textarea
                      type="text"
                      id="address"
                      value={address}
                      onChange={(e) => {
                  const value = e.target.value;

                  setAddress(value);

                  if (value.trim()) {
                    setFormErrors((prev) => ({
                      ...prev,
                      address: "",
                    }));
                  }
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
                  <div>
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
                <div className="address-row">
                  <div>
                    <label htmlFor="totalamount">Total Amount*</label>
                    <input
                      type="text"
                      id="totalamount"
                      value={totalamount}
                      onChange={(e) => {
                  const value = e.target.value;
                  setTotalAmount(value);
                  if (value.trim()) {
                    setFormErrors((prev) => ({
                      ...prev,
                      totalamount: "",
                    }));
                  }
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

                {/* Add-On Products */}
                <div className="addon-heading">Select Addon Products</div>
                {addOnProducts.length > 0 && (
                  <div className="addon-menu">
                    <div className="addon-grid">
                      {addOnProducts.map((addOn, index) => {
                        const selected = selectedItems[addOn._id];
                        return (
                          <div
                            key={index}
                            className="add-on-card"
                            onClick={() => {
                              const isSelected = selectedAddOns.some(
                                (item) => item._id === addOn._id,
                              );

                              handleAddOnChange(addOn, !isSelected);
                            }}
                            style={{
                              border: "1px solid #ddd",
                              borderRadius: "8px",
                              padding: "12px",
                              backgroundColor: "white",
                              display: "flex",
                              alignItems: "center",
                              gap: "10px",
                            }}
                          >
                            <input
                              type="checkbox"
                              id={`addon-${index}`}
                              checked={selectedAddOns.some(
                                (item) => item._id === addOn._id,
                              )}
                              onClick={(e) => e.stopPropagation()}
                              onChange={(e) =>
                                handleAddOnChange(addOn, e.target.checked)
                              }
                              style={{ transform: "scale(1.2)" }}
                            />
                            <img
                              src={`${BASE_URL}/api/uploads/compressed_webp/${addOn.image}`}
                              alt={addOn.title}
                              style={{
                                width: "60px",
                                height: "60px",
                                objectFit: "cover",
                                borderRadius: "4px",
                              }}
                            />
                            <div className="addon-product-info">
                              <div className="item-title">{addOn?.title}</div>

                              <div className="item-price">₹{addOn?.price}</div>
                            </div>
                            <div className="right-section">
                              <button
                                onClick={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  changeQuantity(addOn._id, -1);
                                }}
                                className="qty-btn"
                              >
                                −
                              </button>
                              <span className="qty">
                                {selected?.quantity || 1}
                              </span>
                              <button
                                onClick={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  changeQuantity(addOn._id, 1);
                                }}
                                className="qty-btn"
                              >
                                +
                              </button>
                              <div className="total-price">
                                ₹{addOn.price * (selected?.quantity || 1)}
                              </div>
                            </div>
                          </div>
                        );
                      })}{" "}
                    </div>
                  </div>
                )}

                {themeProducts.length > 0 && (
                  <div className="addon-heading">Select Theme </div>
                )}
                {themeProducts.length > 0 && (
                  <div className="addon-menu">
                    <div className="addon-grid">
                      {themeProducts.map((theme, index) => {
                        return (
                          <div
                            key={index}
                            className="add-on-card"
                            style={{
                              border: "1px solid #ddd",
                              borderRadius: "8px",
                              padding: "12px",
                              backgroundColor: "white",
                              display: "flex",
                              alignItems: "center",
                              gap: "10px",
                            }}
                          >
                            <input
                              type="checkbox"
                              id={`theme-${index}`}
                              checked={selectedTheme.some(
                                (item) => item._id === theme._id,
                              )}
                              onChange={(e) =>
                                handleThemeChange(theme, e.target.checked)
                              }
                              style={{ transform: "scale(1.2)" }}
                            />
                            <img
                              src={`${BASE_URL}/api/uploads/compressed_webp/${theme.image}`}
                              alt={theme.title}
                              style={{
                                width: "60px",
                                height: "60px",
                                objectFit: "cover",
                                borderRadius: "4px",
                              }}
                            />
                            <div style={{ flex: 1 }}>
                              <label
                                htmlFor={`theme-${index}`}
                                style={{
                                  fontWeight: "bold",
                                  cursor: "pointer",
                                  display: "block",
                                  marginBottom: "4px",
                                }}
                              >
                                {theme.title}
                              </label>
                              <p
                                style={{
                                  margin: "0",
                                  fontSize: "12px",
                                  color: "#666",
                                  marginBottom: "4px",
                                }}
                              >
                                {theme.description}
                              </p>
                            </div>
                          </div>
                        );
                      })}{" "}
                    </div>
                    {selectedTheme.length > 0 && (
                      <div
                        style={{
                          marginTop: "15px",
                          padding: "10px",
                          backgroundColor: "#e8f5e8",
                          borderRadius: "5px",
                          border: "1px solid #28a745",
                        }}
                      >
                        <h4 style={{ margin: "0 0 10px 0", color: "#28a745" }}>
                          Selected Themes:
                        </h4>
                        <ul style={{ margin: "0", paddingLeft: "20px" }}>
                          {selectedTheme.map((theme, index) => {
                            return (
                              <li key={index} style={{ marginBottom: "5px" }}>
                                {theme.title}
                              </li>
                            );
                          })}
                        </ul>
                        {/* <p style={{ 
                  margin: "10px 0 0 0", 
                  fontWeight: "bold", 
                  fontSize: "16px",
                  color: "#28a745"
                }}>
                  Total Add-Ons: ₹{addOnsTotalPrice}
                </p> */}
                      </div>
                    )}
                  </div>
                )}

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

                <div className="checkoutInputType border-1 rounded-4">
                  <div
                    style={{
                      fontSize: "18px",
                      fontWeight: "600",
                      marginBottom: "8px",
                      marginTop: "12px",
                    }}
                  >
                    Share your comments (if any)
                  </div>
                  <div className="addon-form">
                    {commentFields.map((field, index) => (
                      <div key={index} className="comment-container">
                        <input
                          style={{ marginBottom: "8px" }}
                          className="comment-input"
                          value={comment.split("\n")[index] || ""}
                          onChange={(e) => handleComment(index, e.target.value)}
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
                <div className="createOrderBtn-container">
                  <div style={{ flex: "1" }}>
                    {/* Create Order */}
                    <button onClick={handleSubmit} className="createOrder-btn">
                      {lloading ? "Creating Order..." : "Create Order"}
                    </button>
                  </div>
                  <div style={{ flex: "1" }}>
                    <button
                      className="createOrder-btn"
                      type="button"
                      onClick={(e) => {
                        handleSubmit(e, true);
                      }}
                      disabled={lloading}
                    >
                      {lloading
                        ? "Creating Emergency Order..."
                        : "Create Emergency Order"}
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <>
                {" "}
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
          </div>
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
              href={`https://horaservices.com/wonderland/invite?eventid=${eventResponse?._id}`}
            >{`https://horaservices.com/wonderland/invite?eventid=${eventResponse?._id}`}</a>
          </p>
        )}
      </div>
      {product && (
        <div className="createDecor-container order-summary-container">
          <div className="summary-header">
            <h2 className="createOrder pageHeading">Order Summary</h2>
          </div>

          {/* Product */}
          <div className="summary-product">
            Product URL:{" "}
            <a
              href={product?.productUrl || "#"}
              target="_blank"
              rel="noopener noreferrer"
            >
              {product?.productUrl || "N/A"}
            </a>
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

          {/* Inclusions */}
          {product?.inclusion?.length > 0 && (
            <div className="summary-section">
              <h4>Inclusions :</h4>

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
            </div>
          )}

          {/* Selected Add-Ons */}
          {/* Selected Add-Ons */}
          {selectedAddOns.length > 0 && (
            <div className="summary-section">
              <h4>Add-Ons :</h4>

              <ul className="summary-list">
                {selectedAddOns.map((addOn, index) => {
                  const quantity = selectedItems[addOn._id]?.quantity || 1;

                  const totalPrice = Number(addOn.price || 0) * quantity;

                  return (
                    <li key={addOn._id} className="summary-row">
                      <span>
                        {index + 1}. {addOn.title} × {quantity}
                      </span>

                      <span>₹{totalPrice}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {/* Selected Themes */}
          {selectedTheme.length > 0 && (
            <div className="summary-section">
              <h4>Themes :</h4>

              <ul className="summary-list">
                {selectedTheme.map((theme, index) => (
                  <li key={theme._id} className="summary-row">
                    <span>
                      {index + 1}. {theme.title}
                    </span>
                  </li>
                ))}
              </ul>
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

            <div className="amount-summary-row">
              <span>Advance Amount :</span>
              <span>₹{advanceamount || 0}</span>
            </div>

            <div className="amount-summary-row balance-row">
              <span>Balance Amount :</span>
              <span>₹{balanceamount || 0}</span>
            </div>

            {message === "Customer exists." && (
              <button onClick={copyOrderSummary} style={style.buttonPrimary}>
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
  buttonSecondary: {
    padding: "10px 20px",
    backgroundColor: "#9252AA",
    color: "#fff",
    border: "none",
    borderRadius: "5px",
    cursor: "pointer",
  },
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

export default AddPhotoOrder;
