
"use client";

import { useEffect, useState } from "react";
import "./cities.css";
import { BASE_URL } from "../../../utils/apiconstant";
import Popup from "@/app/component/CommonPopup";

export default function CityManagement() {
    const [cities, setCities] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [search, setSearch] = useState("");
    const [showModal, setShowModal] = useState(false);
    const [editId, setEditId] = useState(null);
    const [cityName, setCityName] = useState("");

    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    const [statusPopup, setStatusPopup] = useState(false);
    const [selectedCity, setSelectedCity] = useState(null);
    const [statusLoading, setStatusLoading] = useState(false);

    // GET ALL CITIES
    const fetchCities = async () => {
        try {
            setLoading(true);

            const response = await fetch(
                `${BASE_URL}/api/cities/admin`
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Failed to fetch cities");
            }

            setCities(data.cities || []);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchCities();
    }, []);

    // OPEN ADD POPUP
    const handleAdd = () => {
        setEditId(null);
        setCityName("");
        setError("");
        setShowModal(true);
    };

    // OPEN EDIT POPUP
    const handleEdit = (city) => {
        setEditId(city._id);
        setCityName(city.name);
        setError("");
        setShowModal(true);
    };

    // CLOSE ADD / EDIT POPUP
    const closeCityPopup = () => {
        setShowModal(false);
        setCityName("");
        setEditId(null);
        setError("");
    };

    // ADD / UPDATE CITY
    const handleSubmit = async () => {
        if (!cityName.trim()) {
            setError("Please enter city name");
            return;
        }

        try {
            setSaving(true);
            setError("");

            const url = editId
                ? `${BASE_URL}/api/cities/${editId}`
                : `${BASE_URL}/api/cities`;

            const response = await fetch(url, {
                method: editId ? "PUT" : "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    name: cityName.trim(),
                }),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Something went wrong");
            }

            const isEditing = !!editId;

            closeCityPopup();

            setMessage(
                isEditing
                    ? "City updated successfully"
                    : "City added successfully"
            );

            await fetchCities();

        } catch (err) {
            setError(err.message);
        } finally {
            setSaving(false);
        }
    };

    // OPEN STATUS CONFIRMATION POPUP
    const openStatusPopup = (city) => {
        setSelectedCity(city);
        setError("");
        setStatusPopup(true);
    };

    // CLOSE STATUS POPUP
    const closeStatusPopup = () => {
        setStatusPopup(false);
        setSelectedCity(null);
        setError("");
    };

    // ACTIVATE / DEACTIVATE CITY
    const handleToggleStatus = async () => {
        if (!selectedCity) return;

        try {
            setStatusLoading(true);
            setError("");

            const response = await fetch(
                `${BASE_URL}/api/cities/${selectedCity._id}`,
                {
                    method: "PUT",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        isActive: !selectedCity.isActive,
                    }),
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Status update failed");
            }

            setCities((prev) =>
                prev.map((item) =>
                    item._id === selectedCity._id
                        ? {
                            ...item,
                            isActive: !selectedCity.isActive,
                        }
                        : item
                )
            );

            setMessage(
                selectedCity.isActive
                    ? "City deactivated successfully"
                    : "City activated successfully"
            );

            closeStatusPopup();

        } catch (err) {
            setError(err.message);
        } finally {
            setStatusLoading(false);
        }
    };

    // SEARCH
    const filteredCities = cities.filter((city) =>
        city.name.toLowerCase().includes(search.toLowerCase())
    );

    const activeCount = cities.filter(
        (city) => city.isActive
    ).length;

    const inactiveCount = cities.length - activeCount;

    return (
        <div className="city-page">

            {/* HEADER */}
            <div className="city-header">
                <div>
                    <h1>Cities</h1>
                </div>

                <button
                    className="city-add-btn"
                    onClick={handleAdd}
                >
                    <span>+</span> Add New City
                </button>
            </div>

            {/* STATS */}
            <div className="city-stats">

                <div className="city-stat-card">
                    <div className="city-stat-icon total-icon">C</div>
                    <div>
                        <p>Total Cities</p>
                        <h2>{cities.length}</h2>
                    </div>
                </div>

                <div className="city-stat-card">
                    <div className="city-stat-icon active-icon">✓</div>
                    <div>
                        <p>Active Cities</p>
                        <h2>{activeCount}</h2>
                    </div>
                </div>

                <div className="city-stat-card">
                    <div className="city-stat-icon inactive-icon">−</div>
                    <div>
                        <p>Inactive Cities</p>
                        <h2>{inactiveCount}</h2>
                    </div>
                </div>

            </div>

            {/* SUCCESS MESSAGE */}
            {message && (
                <div className="city-success-message">
                    {message}
                    <button onClick={() => setMessage("")}>×</button>
                </div>
            )}

            {/* ERROR MESSAGE */}
            {error && !showModal && !statusPopup && (
                <div className="city-error-message">
                    {error}
                    <button onClick={() => setError("")}>×</button>
                </div>
            )}

            {/* TABLE SECTION */}
            <div className="city-table-card">

                <div className="city-table-header">
                    <div>
                        <h3>All Cities</h3>
                        <p>View and manage all available cities.</p>
                    </div>

                    <div className="city-search">
                        <span>⌕</span>
                        <input
                            type="text"
                            placeholder="Search city..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </div>
                </div>

                <div className="city-table-wrapper">

                    <table className="city-table">
                        <thead>
                            <tr>
                                <th>#</th>
                                <th>City Name</th>
                                <th>Status</th>
                                <th>Created At</th>
                                <th>Actions</th>
                            </tr>
                        </thead>

                        <tbody>

                            {loading ? (
                                <tr>
                                    <td colSpan="5" className="city-empty">
                                        Loading cities...
                                    </td>
                                </tr>
                            ) : filteredCities.length === 0 ? (
                                <tr>
                                    <td colSpan="5" className="city-empty">
                                        No cities found.
                                    </td>
                                </tr>
                            ) : (
                                filteredCities.map((city, index) => (
                                    <tr key={city._id}>

                                        <td>{index + 1}</td>

                                        <td>
                                            <div className="city-name-cell">
                                                <span>{city.name}</span>
                                            </div>
                                        </td>

                                        <td>
                                            <span
                                                className={`city-status ${city.isActive
                                                        ? "status-active"
                                                        : "status-inactive"
                                                    }`}
                                            >
                                                {city.isActive ? "Active" : "Inactive"}
                                            </span>
                                        </td>

                                        <td>
                                            {city.createdAt
                                                ? new Date(
                                                    city.createdAt
                                                ).toLocaleDateString("en-IN")
                                                : "-"}
                                        </td>

                                        <td>
                                            <div className="city-actions">

                                                <button
                                                    className="city-edit-btn"
                                                    onClick={() => handleEdit(city)}
                                                >
                                                    Edit
                                                </button>

                                                <button
                                                    className={`city-toggle-btn ${city.isActive
                                                            ? "deactivate-btn"
                                                            : "activate-btn"
                                                        }`}
                                                    onClick={() => openStatusPopup(city)}
                                                >
                                                    {city.isActive
                                                        ? "Deactivate"
                                                        : "Activate"}
                                                </button>

                                            </div>
                                        </td>

                                    </tr>
                                ))
                            )}

                        </tbody>
                    </table>

                </div>

                {!loading && (
                    <div className="city-table-footer">
                        Showing {filteredCities.length} of {cities.length} cities
                    </div>
                )}

            </div>

            {/* ADD / EDIT CITY POPUP */}
            <Popup
                isOpen={showModal}
                onClose={closeCityPopup}
                heading={editId ? "Edit City" : "Add New City"}
                popupBody={
                    <div className="city-form-group">
                        <label htmlFor="cityName">
                            City Name <span>*</span>
                        </label>

                        <input
                            id="cityName"
                            type="text"
                            placeholder="Enter city name"
                            value={cityName}
                            onChange={(e) => {
                                setCityName(e.target.value);
                                setError("");
                            }}
                            autoFocus
                        />

                        {error && (
                            <p className="city-form-error">{error}</p>
                        )}
                    </div>
                }
                buttonText={
                    saving
                        ? "Saving..."
                        : editId
                            ? "Update City"
                            : "Add City"
                }
                mainButtonAction={handleSubmit}
                disabled={saving}
                mainBtnVisible={true}
            />

            {/* ACTIVATE / DEACTIVATE CONFIRMATION POPUP */}
            <Popup
                isOpen={statusPopup}
                onClose={closeStatusPopup}
                heading={
                    selectedCity?.isActive
                        ? "Deactivate City"
                        : "Activate City"
                }
                popupBody={
                    <div>
                        <p>
                            Are you sure you want to{" "}
                            {selectedCity?.isActive
                                ? "deactivate"
                                : "activate"}{" "}
                            <strong>{selectedCity?.name}</strong>?
                        </p>

                        {error && (
                            <p className="city-form-error">{error}</p>
                        )}
                    </div>
                }
                buttonText={
                    statusLoading ? "Please wait..." : "Yes, Confirm"
                }
                mainButtonAction={handleToggleStatus}
                disabled={statusLoading}
                mainBtnVisible={true}
            />

        </div>
    );
}
