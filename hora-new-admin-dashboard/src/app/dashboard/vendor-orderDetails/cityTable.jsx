import { useState, useEffect } from "react";
import axios from "axios";
import getOrderType from "../../../utils/getOrderType";
import { ADMIN_ORDER_LIST, BASE_URL } from "../../../utils/apiconstant";
import { getCities } from "../../../services/cities";

const VendorCityTable = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [showTable, setShowTable] = useState(false);

  const [selectedKey, setSelectedKey] = useState("");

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
  

  const handleDropdownChange = (e) => {
    const key = e.target.value;
    console.log(key, "key");
    setSelectedKey(key);
  };

  const fetchFilteredOrders = async () => {
    setLoading(true);
    console.log(selectedKey, "selectedkey");
    if (selectedKey === "") {
      alert("Please select an order type first.");
      return;
    }
    
    try {
      const requestBody = {
        page: 1,
        per_page: 5000,
        status: 1,
        order_locality: "",
        start_date: startDate || null,
        end_date: endDate || null,
      };

      // Only add type parameter if selectedKey is not "all"
      if (selectedKey !== "all") {
        requestBody.type = parseInt(selectedKey);
      }

      const { data } = await axios.post(BASE_URL + ADMIN_ORDER_LIST, requestBody);

      setOrders(data.data?.order || []);
      setShowTable(true);
    } catch (error) {
      console.error("Error fetching orders:", error);
    }
    setLoading(false);
  };

  const ratingRanges = ["0-6", "6-8", "9-10", "No Rating"];

  // Calculate city ratings based on orders
  const getCityRatings = () => {
    const cityRatings = {
      Hyderabad: { "0-6": 0, "6-8": 0, "9-10": 0, "No Rating": 0 },
      Delhi: { "0-6": 0, "6-8": 0, "9-10": 0, "No Rating": 0 },
      Mumbai: { "0-6": 0, "6-8": 0, "9-10": 0, "No Rating": 0 },
      Bangalore: { "0-6": 0, "6-8": 0, "9-10": 0, "No Rating": 0 },
    };

    orders.forEach((order) => {
      let city = order?.order_locality?.trim() || "Unknown City";
      if (city.toLowerCase() === "hyderbad") city = "Hyderabad";
      if (!cities.includes(city)) return; // Skip cities not in our list

      const ratingArray = order?.userReviewRatingArray || [];
      if (ratingArray.length === 0) {
        cityRatings[city]["No Rating"] += 1;
      } else {
        const rating = ratingArray[0];
        if (rating === "0-6") cityRatings[city]["0-6"] += 1;
        else if (rating === "6-8") cityRatings[city]["6-8"] += 1;
        else if (rating === "9-10") cityRatings[city]["9-10"] += 1;
      }
    });

    return cityRatings;
  };

  const cityRatings = getCityRatings();

  return (
    <div
      style={{
        maxWidth: "500px",
        margin: "40px auto",
        textAlign: "center",
        background: "#fff",
        padding: "20px",
        boxShadow: "0px 4px 10px rgba(0,0,0,0.1)",
        borderRadius: "10px",
      }}
    >
      <h2
        style={{
          textAlign: "center",
          fontSize: "32px",
          fontWeight: "bold",
          marginBottom: "20px",
          color: "#333",
          textShadow: "2px 2px 8px rgba(0,0,0,0.2)",
        }}
      >
        Cities By Ratings <span style={{fontSize: "10px"}}>(Fullfillment date)</span>
      </h2>
      <div className="flex space-x-4">
        <div className="w-full">
          <label
            htmlFor="startDate"
            className="block text-sm font-medium text-gray-700"
          >
            Start Date
          </label>
          <input
            type="date"
            id="startDate"
            className="p-2 border rounded-md w-full mb-2"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
        </div>

        <div className="w-full">
          <label
            htmlFor="endDate"
            className="block text-sm font-medium text-gray-700"
          >
            End Date
          </label>
          <input
            type="date"
            id="endDate"
            className="p-2 border rounded-md w-full mb-2"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
          />
        </div>
      </div>
      <div
        style={{
          padding: "16px",
          borderRadius: "8px",
          maxWidth: "300px",
          marginLeft: "88px",
          marginBottom: "10px",
        }}
      >
        <label style={{ display: "block", marginBottom: "8px" }}>
          Select Order Type:
        </label>
        <select
          onChange={handleDropdownChange}
          defaultValue=""
          style={{
            width: "100%",
            padding: "8px",
            borderRadius: "4px",
            border: "1px solid #ccc",
          }}
        >
          <option value="" disabled>
            -- Select --
          </option>
          <option value="all">All</option>
          {[...Array(8)].map((_, i) => {
            const value = i + 1;
            return (
              <option key={value} value={value}>
                {getOrderType(value)}
              </option>
            );
          })}
        </select>
      </div>

      <button
        onClick={fetchFilteredOrders}
        style={{
          padding: "8px 16px",
          background:
            "linear-gradient(90deg, rgba(221, 94, 137, 0.8), #97538c)",
          color: "#fff",
          border: "none",
          borderRadius: "5px",
          cursor: "pointer",
        }}
      >
        Submit
      </button>
      {loading ? (
        <p style={{ textAlign: "center", fontSize: "18px", color: "#666" }}>
          Loading orders...
        </p>
      ) : showTable ? (
        <div style={{ overflowX: "auto" }}>
          <table
            style={{
              width: "100%",
              borderCollapse: "collapse",
              border: "1px solid #ddd",
              borderRadius: "10px",
              boxShadow: "0px 4px 10px rgba(0,0,0,0.1)",
              backdropFilter: "blur(10px)",
              background: "rgba(255, 255, 255, 0.7)",
            }}
          >
            <thead>
              <tr
                style={{
                  background:
                    "linear-gradient(90deg, rgba(221, 94, 137, 0.8), #97538c)",
                  color: "#fff",
                }}
              >
                <th style={{ padding: "12px", fontSize: "18px" }}>City</th>
                {ratingRanges.map((range) => (
                  <th
                    key={range}
                    style={{
                      padding: "12px",
                      fontSize: "18px",
                      textAlign: "center",
                    }}
                  >
                    {range}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Object.entries(cityRatings).map(([city, ratings]) => (
                <tr
                  key={city}
                  style={{
                    backgroundColor: "#fff",
                    transition: "background 0.3s ease-in-out",
                    borderBottom: "1px solid #ddd",
                  }}
                  onMouseEnter={(e) =>
                    (e.currentTarget.style.backgroundColor = "#f3f8ff")
                  }
                  onMouseLeave={(e) =>
                    (e.currentTarget.style.backgroundColor = "#fff")
                  }
                >
                  <td
                    style={{ padding: "12px", fontSize: "18px", color: "#444" }}
                  >
                    {city}
                  </td>
                  {ratingRanges.map((range) => (
                    <td
                      key={range}
                      style={{
                        padding: "12px",
                        fontSize: "18px",
                        textAlign: "center",
                        color: "#222",
                      }}
                    >
                      {ratings[range]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  );
};

export default VendorCityTable;