import React from "react";
import { useState, useEffect } from "react";
import { timeSlotOptions } from "../../utils/timeSlots";
import { pincodes } from "../../utils/pincodes";
import Select from "react-select";
import "../../app/dashboard/decoration-createorder/createorder.css";
import { getCities } from "@/services/cities";
import axios from "axios";
import {
  BASE_URL,
  CONFIRM_ORDER_ENDPOINT,
  SAVE_LOCATION_ENDPOINT,
  API_SUCCESS_CODE,
  ADMIN_USER_LIST,
  CREATE_WONDERLAND_EVENT,
} from "../../utils/apiconstant";
import { formatDate } from "../../utils/formateDate";
import SearchWithDropDown from "./SearchWithDropDown"
// import { json } from 'stream/consumers';

const CreateOrderForm = ({
  calculateFinalTotal,
  deliveryCharges,
  itemDataId,
  calculateAdvancePayment,
  peopleCount,
  selectedOption,
  selectedMealList,
  includeDisposable,
  includeTables,
  setEventFormData,
  eventFormData,
  setEventResponse,
  eventResponse,
  setWonderlandEvent,
  wonderlandevent,
}) => {
  console.log(calculateAdvancePayment, "calculateAdvancePayment");
  console.log(calculateFinalTotal, "calculateFinalTotal");
  console.log(selectedOption, "selectedOption");
  console.log(selectedMealList, "selectedMealList");
  console.log(includeDisposable, "includeDisposable");
  console.log(includeTables, "includeTables");

  const [newCustomerName, setNewCustomerName] = useState("");
  const [newCustomerPhone, setNewCustomerPhone] = useState("");
  const [date, setDate] = useState("");
  const [customerNumber, setCustomerNumber] = useState("");
  const [address, setAddress] = useState("");
  const [googleLocation, setGoogleLocation] = useState("");
  const [timeSlot, setTimeSlot] = useState("");
  const [city, setCity] = useState("");
  const [pincode, setPincode] = useState("");
  const [teams, setTeams] = useState([]);
  const [pincodeMessage, setPincodeMessage] = useState("");
  const [pincodeMessageColor, setPincodeMessageColor] = useState("");
  const [totalamount, setTotalAmount] = useState();
  const [advanceamount, setAdvanceAmount] = useState();
  const [balanceamount, setBalanceAmount] = useState();
  const [orderTakenBy, setOrderTakenBy] = useState("");
  const [comment, setComment] = useState("");
  const [showPopup, setShowPopup] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [messageColor, setMessageColor] = useState("");
  const [customerId, setCustomerId] = useState(null);
  const [errors, setErrors] = useState({});

  // const [showButton, setShowButton] = useState(false);
  // const [inclusion, setInclusion] = useState("");
  // const [totalDiscount, setTotalDiscount] = useState()
  const [lloading, setlLoading] = useState(false);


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

  let inclusion = ` *Inclusions:*
                - Complementary - Green salad, Mint Chutney, Achar
                - Doorstep Delivery
                - Disposable plates, Fork, Spoon, Tissue papers, Bisleri Water bottles
                - Freshly cooked food.
            `;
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

  useEffect(() => {
    const finalTotal = calculateFinalTotal();
    const advanceTotal = calculateAdvancePayment();

    console.log("useEffect 1:");
    console.log("calculateFinalTotal:", finalTotal);
    console.log("calculateAdvancePayment:", advanceTotal);

    setTotalAmount(finalTotal);
    setAdvanceAmount(advanceTotal);
  }, [calculateFinalTotal, calculateAdvancePayment]);

  useEffect(() => {
    const finalTotal = calculateFinalTotal();
    const advanceTotal = calculateAdvancePayment();
    const remainingAmount = finalTotal - advanceTotal;

    console.log("useEffect 2:");
    console.log("Final Total:", finalTotal);
    console.log("Advance Total:", advanceTotal);
    console.log("Remaining Amount:", remainingAmount);
    console.log("Delivery Charges:", deliveryCharges);
    // If you want to debug discount-related logic as well:
    // console.log("Discounted Price:", discountedPrice);
    // console.log("Total Price:", totalPrice);

    setBalanceAmount(remainingAmount);
    // setTotalDiscount(Number(deliveryCharges) + Number(totalPrice - discountedPrice));
  }, [calculateFinalTotal, calculateAdvancePayment, deliveryCharges]);
  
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
  

  useEffect(() => {
    const final = parseFloat(totalamount) || 0;
    const advance = parseFloat(advanceamount) || 0;
    const balance = final - advance;
    setBalanceAmount(balance);
  }, [totalamount, advanceamount]);

  // by arti=======================================
  const handleCheckCustomer = async (e) => {
    e.preventDefault();
    setMessage("");
    setLoading(true);

    try {
      const response = await axios.post(`${BASE_URL}${ADMIN_USER_LIST}`, {
        phone: customerNumber, // Filter by phone directly
        per_page: 1, // Fetch only 1 result
        role: "customer",
      });

      const users = response?.data?.data?.users || [];

      if (users.length > 0) {
        setMessage("Customer exists.");
        setMessageColor("green");
        setCustomerId(users[0]); // Store the first matching user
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
    console.log(requestData, "requestion data");
    try {
      const response = await axios.post(
        `${BASE_URL}/api/admin/user_signup`,
        requestData,
      );
      console.log(JSON.stringify(response.data), "aarti");
      console.log("Customer added:", response.data.dataToSave._id);
      setCustomerId(response.data.dataToSave);
      setMessage("Customer successfully added.");
      // window.location.reload(false);
      setMessageColor("green");
      setShowPopup(false);
    } catch (err) {
      console.error("Error adding customer:", err);
      setMessage("Failed to add customer.");
      setMessageColor("red");
    }
  };

  // useEffect(() => {
  //     console.log("showButton state updated:", showButton);
  // }, [showButton]);

  console.log(itemDataId, "itemDataId");
  const saveAddress = async () => {
    try {
      const url = BASE_URL + SAVE_LOCATION_ENDPOINT;

      const address2 = address;
      const requestDataa = {
        address1: address2,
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
  const handleComment = (e) => {
    const commentText = e.target.value;
    setComment(commentText);
  };

  const decoration_comments =
    (comment || "") +
    (includeTables === true
      ? "\nYou've picked the serving table with a cloth for ₹1200."
      : "");

  // Now decoration_comments includes both the comment and the booking message if applicable

  console.log("decoration_comments:", decoration_comments);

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

  const handleSubmit = async (e, isEmergency = false) => {
    e.preventDefault();


    const newErrors = {};

    if (!customerNumber || customerNumber.length !== 10) {
      newErrors.customerNumber = "Please enter 10 digit customer number";
    }

    if (!orderTakenBy) {
      newErrors.orderTakenBy = "Please select order taken by";
    }

    if (!date) {
      newErrors.date = "Please select date";
    }

    if (!timeSlot) {
      newErrors.timeSlot = "Please select time slot";
    }

    if (!address.trim()) {
      newErrors.address = "Please enter address";
    }

    if (!totalamount) {
      newErrors.totalamount = "Please enter total amount";
    }

    if (!city) {
      newErrors.city = "Please select city";
    }

    if (!pincode) {
      newErrors.pincode = "Please enter pincode";
    }

    setErrors(newErrors);

    if (Object.keys(newErrors).length > 0) {
      return;
    }


    setlLoading(true);
    const formattedDate = date ? formatDate(date) : null;

    const addressID = await saveAddress();

    if (!addressID) {
      console.error("Address ID is missing");
      return;
    }

    let type;

    // if (selectedOption === "food-delivery") {
    if (
      selectedOption === "food-delivery" ||
      selectedOption === "food-customization"
    ) {
      type = 6;
    } else if (selectedOption === "live-catering") {
      type = 7;
    }

    console.log("selectedMealListselectedMealList", selectedMealList);

    const requestData = {
      add_on: inclusion,
      phone_no: customerNumber,
      toId: "",
      order_time: timeSlot.value,
      no_of_people: peopleCount,
      type: type,
      fromId: customerId,
      is_discount: "0",
      addressId: addressID,
      order_pincode: pincode,
      order_date: formattedDate,
      no_of_burner: true,
      order_locality: city,
      total_amount: totalamount,
      orderApplianceIds: [],
      payable_amount: totalamount,
      advance_amount: advanceamount,
      is_gst: "0",
      order_type: true,
      items: selectedMealList,
      decoration_comments: decoration_comments,
      status: isEmergency ? 0 : 1,
      balance_amount: balanceamount,
      order_taken_by: orderTakenBy,
      isPaymentDone: !isEmergency,
      isEmergencyOrder: isEmergency,
      order_status: isEmergency ? 7 : 0,
      // selecteditems: selectedMealList,
    };
    console.log(requestData, "request data");

    try {
      const response = await axios.post(
        `${BASE_URL}${CONFIRM_ORDER_ENDPOINT}`,
        requestData,
      );
      if (response.status === 200 || response.status === 201) {
        if(wonderlandevent){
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

  const convertToISO = (date) => {
    if (!date) return "";
    return new Date(`${date}T00:00:00.000Z`).toISOString();
  };

  useEffect(() => {
    setEventFormData((prev) => ({
      ...prev,
      userId: customerId?._id || "",
      eventType: "",
      hostName: wonderlandevent || "",
      eventDate: (date && convertToISO(date)) || "",
      location: address || "",
      googleMapLink: googleLocation || "",
    }));
  }, [customerId, wonderlandevent, date, address, googleLocation]);

  const copyOrderSummary = () => {
    let inclusions;

    // Format date function
    const formatDate = (inputDate) => {
      const dateObj = new Date(inputDate);
      const day = String(dateObj.getDate()).padStart(2, "0"); // Ensures 2-digit day
      const month = dateObj.toLocaleString("en-US", { month: "long" }); // Full month name
      const year = dateObj.getFullYear();
      return `${day}-${month}-${year}`;
    };

    const formattedDate = date ? formatDate(date) : "To be shared by customer";

    // Set inclusions based on selected option
    if (selectedOption === "food-delivery") {
      inclusions = [
        "Complementary - Green salad, Mint Chutney, Achar",
        "Doorstep Delivery",
        "Freshly cooked food",
        "Fork, Spoon, Tissue papers",
      ];
      if (includeDisposable) {
        inclusions.push("Disposable plates, Bisleri Water bottles");
      }
    } else if (selectedOption === "live-catering") {
      inclusions = [
        "Well Groomed Waiters (2 Nos)",
        "Bone-china Crockery & Quality disposal for loose items",
        "Transport (to & fro)",
        "Dustbin with Garbage bag",
        "Head Mask for waiters & chefs",
        "Chafing Dish",
        "Cocktail Napkins",
        "2 Chefs",
      ];
    } else {
      inclusions = ["No specific inclusions for this order type"];
    }

    // Create order summary with WhatsApp-friendly formatting
    let orderData = `*${
      selectedOption.charAt(0).toUpperCase() + selectedOption.slice(1)
    } Order Summary:*\n\n`;
    orderData += `*City:* ${city}\n`;
    orderData += `*Date:* ${formattedDate}\n`;
    orderData += `*Time of Delivery:* ${timeSlot ? timeSlot.value : "To be shared by customer"
      }\n`;
    orderData += `*Customer Number:* ${customerNumber}\n`;
    orderData += `*Address:* ${address}\n`;
    orderData += `*Google Map Location:* ${googleLocation}\n`;
    orderData += `*Guest Count:* ${peopleCount}\n\n`;

    // Financial information
    orderData += `*Total amount:* ₹${totalamount}\n`;
    orderData += `*Advance Amount:* ₹${advanceamount}\n`;
    orderData += `*Balance Amount:* ₹${balanceamount}\n\n`;

    if (selectedOption === "live-catering") {
      orderData += `*Dishes:*\n`;
      selectedMealList.forEach((item) => {
        orderData += `• ${item.name}\n`;
      });
    }

    if (selectedOption === "food-delivery") {
      orderData += `*Dishes:*\n`;

      selectedMealList?.forEach((item) => {
        let quantity = parseFloat(item.quantity) * peopleCount;
        const itemCount = selectedMealList.length;
        const mainCourseItemCount = selectedMealList.filter(
          (meal) => meal.id[0] === "63f1b6b7ed240f7a09f7e2de",
        ).length;
        const appetizerItemCount = selectedMealList.filter(
          (meal) => meal.id[0] === "63f1b39a4082ee76673a0a9f",
        ).length;
        const breadItemCount = selectedMealList.filter(
          (meal) => meal.id[0] === "63edc4757e1b370928b149b3",
        ).length;

        if (
          (item.id[0] === "63f1b6b7ed240f7a09f7e2de" &&
            mainCourseItemCount > 1) ||
          (item.id[0] === "63f1b39a4082ee76673a0a9f" &&
            appetizerItemCount > 1) ||
          (item.id[0] === "63edc4757e1b370928b149b3" && breadItemCount > 1)
        ) {
          if (itemCount > 5) {
            const adjustment =
              itemCount === 6
                ? 0.15
                : itemCount === 8
                  ? 0.25
                  : itemCount === 9
                    ? 0.3
                    : itemCount === 10
                      ? 0.35
                      : itemCount >= 12
                        ? 0.5
                        : 0;
            quantity *= 1 - adjustment;
          }
        }

        quantity = Math.round(quantity);
        let unit = item.unit;

        if (quantity >= 1000) {
          quantity /= 1000;
          if (unit === "Gram") unit = "KG";
          else if (unit === "ml") unit = "L";
        }

        orderData += `• ${item.name}: ${quantity} ${unit}\n`;
      });
    }



    // Inclusions section
    orderData += `\n*Inclusions:*\n`;
    inclusions.forEach((item) => {
      orderData += `• ${item}\n`;
    });


    orderData += `\n*Comments:* ${comment || "No comments"}\n`;
    orderData += `*Order Taken By:* ${orderTakenBy}\n`;

    // Copy to clipboard
    navigator.clipboard
      .writeText(orderData)
      .then(() => {
        alert("Order summary copied to clipboard!");
      })
      .catch((error) => {
        console.error("Error copying to clipboard", error);
        // Fallback for mobile
        const textArea = document.createElement("textarea");
        textArea.value = orderData;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand("copy");
        document.body.removeChild(textArea);
        alert("Order summary copied to clipboard!");
      });
  };

  return (
    <>
      <form onSubmit={handleSubmit}>
        <>
          <label htmlFor="customerNumber" style={style.label}>
            Customer Number*
          </label>
          <input
            type="text"
            id="customerNumber"
            value={customerNumber}
            onInput={(e) => {
              const value = e.target.value.replace(/\D/g, "");
              setCustomerNumber(value);

              if (value.length === 10) {
                setErrors((prev) => ({ ...prev, customerNumber: "" }));
              }
            }}
            placeholder="Customer Number"
            required
            maxLength={10} // Limit to 10 digits
            pattern="\d{10}" // Enforce exactly 10 digits
            inputMode="numeric" // Optimize for numeric input on mobile devices
          />
          {errors.customerNumber && (
            <span style={{ color: "red", marginTop: "5px" }}>{errors.customerNumber}</span>
          )}
          <button
            onClick={handleCheckCustomer}
            className="orderCheck-btn"
            disabled={loading || customerNumber.length !== 10}
          >
            {loading ? "Checking..." : "Check Customer"}
          </button>
          {loading && <p>Loading...</p>} {/* Loader */}
          {<p style={{ color: messageColor }}>{message}</p>}
          {message === "Customer exists." ? (
            <div className="orderDeatils">
              <label htmlFor="orderTakenBy">Order Taken By*</label>

              <SearchWithDropDown
                options={teams?.map((team) => team.name) || []}
                selectedValue={orderTakenBy}
                onChange={(value) => {
                  setOrderTakenBy(value);
                  if (value) {
                    setErrors((prev) => ({ ...prev, orderTakenBy: "" }));
                  }
                }}
                placeholder="Search Team..."
              />
              {errors.orderTakenBy && (
                <span style={{ color: "red", marginTop: "5px" }}>{errors.orderTakenBy}</span>
              )}
              <div
                className="date-time-container"
                style={style.dateTimeContainer}
              >
                <div style={style.dateTimeField}>
                  <label htmlFor="date" style={style.label}>
                    Date *
                  </label>
                  <input
                    type="date"
                    id="date"
                    value={date}
                    onChange={(e) => {
                      setDate(e.target.value);
                      if (e.target.value) {
                        setErrors((prev) => ({ ...prev, date: "" }));
                      }
                    }}
                    required
                    style={style.input}
                  />
                  {errors.date && (
                    <span style={{ color: "red", marginTop: "5px" }}>{errors.date}</span>
                  )}
                </div>

                <div style={style.dateTimeField}>
                  <label htmlFor="timeSlot" style={style.label}>
                    Time Slot*
                  </label>
                  <Select
                    options={timeSlotOptions}
                    value={timeSlot}
                    onChange={(selectedOption) => {
                      setTimeSlot(selectedOption);
                      if (selectedOption) {
                        setErrors((prev) => ({ ...prev, timeSlot: "" }));
                      }
                    }}
                    placeholder="Select Time Slot"
                    required
                  />
                  {errors.timeSlot && (
                    <span style={{ color: "red", marginTop: "5px" }}>{errors.timeSlot}</span>
                  )}
                </div>
                
              </div>
              <label htmlFor="address" style={style.label}>
                Address*
              </label>
              <textarea
                type="text"
                id="address"
                value={address}
                onChange={(e) => {
                  setAddress(e.target.value);

                  if (e.target.value.trim()) {
                    setErrors((prev) => ({ ...prev, address: "" }));
                  }
                }}
                placeholder="Address"
                style={style.textArea}
                required
              />
              {errors.address && (
                <span style={{ color: "red", marginTop: "5px" }}>{errors.address}</span>
              )}

              <label htmlFor="googleLocation" style={style.label}>
                Google Location
              </label>
              <textarea
                type="text"
                id="googleLocation"
                value={googleLocation}
                onChange={(e) => setGoogleLocation(e.target.value)}
                placeholder="googleLocation"
                style={style.textArea}
              />

              <label htmlFor="totalamount" style={style.label}>
                Total Amount*
              </label>
              <input
                type="text"
                id="totalamount"
                value={totalamount}
                onChange={(e) => {
                  setTotalAmount(e.target.value);

                  if (e.target.value) {
                    setErrors((prev) => ({ ...prev, totalamount: "" }));
                  }
                }}
                placeholder="Total Amount"
                required
              />
              {errors.totalamount && (
                <div style={{ color: "red", marginTop: "5px" }}>{errors.totalamount}</div>
              )}
              <label htmlFor="advanceamount" style={style.label}>
                Advance Amount
              </label>
              <input
                type="text"
                id="advanceamount"
                value={advanceamount}
                onChange={(e) => setAdvanceAmount(e.target.value)}
                placeholder="Advance Amount"
              />

              <label htmlFor="balanceamount" style={style.label}>
                Balance Amount
              </label>
              <input
                type="text"
                id="balanceamount"
                value={balanceamount}
                placeholder="Balance Amount"
                disabled
              />

              <div style={{ marginTop: "20px" }}>
                <label htmlFor="wonderlandevent">Wonderland Occasion</label>
                <input
                  type="text"
                  id="wonderlandevent"
                  value={wonderlandevent}
                  onChange={(e) => setWonderlandEvent(e.target.value)}
                  placeholder="Wonderland Occasion"
                />
              </div>

              <div className="checkoutInputType border-1 rounded-4">
                <h4>Share your comments (if any)</h4>
                <textarea
                  className="rounded border border-1 p-1 bg-white text-black"
                  value={comment}
                  onChange={handleComment}
                  rows={4}
                  placeholder="Enter your comment."
                  style={{ width: "100%" }}
                />
              </div>

              <div style={{ margin: "10px 0", width: "100%" }}>
                <label htmlFor="city" style={style.label}>
                  City *
                </label>
                <select
                  id="city"
                  value={city}
                  onChange={(e) => {
                    setCity(e.target.value);

                    if (e.target.value) {
                      setErrors((prev) => ({ ...prev, city: "" }));
                    }
                  }}
                  required
                  style={style.citySelect}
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

                {errors.city && (
                  <span style={{ color: "red", marginTop: "5px" }}>{errors.city}</span>
                )}
              </div>

              <label htmlFor="pincode" style={style.label}>
                Pincode *
              </label>
              <input
                type="text"
                id="pincode"
                value={pincode}
                onChange={(e) => {
                  setPincode(e.target.value);

                  if (e.target.value) {
                    setErrors((prev) => ({ ...prev, pincode: "" }));
                  }
                }}
              />
              {errors.pincode && (
                <span style={{ color: "red", marginTop: "5px" }}>{errors.pincode}</span>
              )}
              <p
                style={{ ...style.pincodeMessage, color: pincodeMessageColor }}
              >
                {pincodeMessage}
              </p>
              <div className="createOrderBtn-container">
                <div style={{ flex: "1" }}>
              <button className="orderCheck-btn" type="submit">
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
                    {lloading ? "Creating Emergency Order..." : "Create Emergency Order"}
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
                      } // Remove non-digits as the user types
                      placeholder="Customer Number"
                      required
                      maxLength={10} // Limit to 10 digits
                      pattern="\d{10}" // Enforce exactly 10 digits
                      inputMode="numeric" // Optimize for numeric input on mobile devices
                    />
                  </label>
                  <br />
                  <button onClick={handleAddCustomer}>Add Customer</button>
                  <button onClick={() => setShowPopup(false)}>Cancel</button>
                </div>
              )}
            </>
          )}
        </>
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
      {message === "Customer exists." && (
        <button onClick={copyOrderSummary} style={style.buttonPrimary}>
          Copy Order Summary(For Customer)
        </button>
      )}
    </>
  );
};
const style = {
  // form csss
  dateTimeContainer: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    margin: "10px 0",
  },
  dateTimeField: {
    flex: 1,
  },
  input: {
    width: "90%",
    padding: "10px",
    fontSize: "16px",
  },
  label: {
    fontWeight: "bold",
    marginBottom: "5px",
    display: "block",
  },
  textArea: {
    width: "665px",
  },
  citySelect: {
    width: "103%",
    padding: "10px",
    borderRadius: "5px",
    fontSize: "16px",
    transition: "border-color 0.3s",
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
  buttonSecondary: {
    padding: "10px 20px",
    backgroundColor: "#9252AA",
    color: "#fff",
    border: "none",
    borderRadius: "5px",
    cursor: "pointer",
  },
  pincodeMessage: {
    fontWeight: "bold",
    fontSize: "15px",
  },
};

export default CreateOrderForm;
