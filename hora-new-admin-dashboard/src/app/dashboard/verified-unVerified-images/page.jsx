
"use client";

import React, { useEffect, useState, useCallback, useRef } from "react";
import axios from "axios";
import Image from "next/image";
import "./DesignImages.css";

import CommonPopup from "../../component/CommonPopup";

import {
    BASE_URL,
    IMAGE_BASE_URL,
    GET_DECORATION_BY_NAME_PANEL,
} from "@/utils/apiconstant";

const API_URL = `${BASE_URL}/api/decoration/design-images`;
const DELETE_API_URL = `${BASE_URL}/api/order/delete-callchecklist-image`;

const ITEMS = [
    "Welcome Board",
    "Flex Design",
    "Cutouts",
    "Sequined Color",
    "Cake Table flex",
];

export default function DesignImagesPage() {
    const [orders, setOrders] = useState([]);

    // Input states
    const [orderId, setOrderId] = useState("");
    const [designName, setDesignName] = useState("");
    const [selectedItems, setSelectedItems] = useState([]);

    // Applied filters
    const [appliedFilters, setAppliedFilters] = useState({
        orderId: "",
        designName: "",
        itemNames: [],
    });

    const [showItemDropdown, setShowItemDropdown] = useState(false);


    // Decoration autocomplete
    const [productSuggestions, setProductSuggestions] = useState([]);
    const [showProductDropdown, setShowProductDropdown] = useState(false);
    const [isProductSelected, setIsProductSelected] = useState(false);
    const [searchingProducts, setSearchingProducts] = useState(false);
    const [dishNameError, setDishNameError] = useState("");

    const productDropdownRef = useRef(null);

    // Dropdown ref
    const dropdownRef = useRef(null);

    // Pagination
    const [page, setPage] = useState(1);
    const [limit] = useState(10);
    const [totalPages, setTotalPages] = useState(0);
    const [total, setTotal] = useState(0);

    // Loading and error
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const [shareLink, setShareLink] = useState("");
    const [copied, setCopied] = useState(false);

    // Image preview
    const [previewImage, setPreviewImage] = useState(null);

    // Delete popup
    const [deletePopup, setDeletePopup] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleting, setDeleting] = useState(false);

    // Fetch Design Images
    const fetchDesignImages = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const params = {
                page,
                limit,
            };

            if (appliedFilters.orderId) {
                params.orderId = (
                    Number(appliedFilters.orderId) - 10800
                ).toString();
            }

            if (appliedFilters.designName) {
                params.designName = appliedFilters.designName;
            }

            if (appliedFilters.itemNames.length) {
                params.itemNames = appliedFilters.itemNames.join(",");
            }

            const response = await axios.get(API_URL, { params });

            if (response.data.error) {
                throw new Error(
                    response.data.message || "Failed to fetch images"
                );
            }

            setOrders(response.data.data || []);
            setTotal(response.data.pagination?.total || 0);
            setTotalPages(response.data.pagination?.totalPages || 0);

        } catch (err) {
            console.error("Design images API error:", err);

            setError(
                err.response?.data?.message ||
                err.message ||
                "Something went wrong"
            );

            setOrders([]);
            setTotal(0);
            setTotalPages(0);

        } finally {
            setLoading(false);
        }
    }, [page, limit, appliedFilters]);


    useEffect(() => {
        const params = new URLSearchParams();

        if (appliedFilters.orderId) {
            params.set("orderId", appliedFilters.orderId -10800);
        }

        if (appliedFilters.designName) {
            params.set("designName", appliedFilters.designName);
        }

        if (appliedFilters.itemNames.length > 0) {
            params.set("itemNames", appliedFilters.itemNames.join(","));
        }

        const query = params.toString();

        setShareLink(
            `https://horaservices.com/item-verification${query ? `?${query}` : ""}`
        );
    }, [appliedFilters]);



    const handleCopyLink = async () => {
        try {
            await navigator.clipboard.writeText(shareLink);
            setCopied(true);

            setTimeout(() => setCopied(false), 2000);
        } catch (error) {
            console.log('%c [ error ]', 'font-size:13px; background:pink; color:#bf2c9f;', error)
            alert("Unable to copy link");
        }
    };

    // Fetch decoration suggestions
    const fetchProducts = async () => {
        if (!designName.trim()) {
            setDishNameError("Please enter decoration name");
            return;
        }

        try {
            setSearchingProducts(true);
            setDishNameError("");
            setShowProductDropdown(false);

            const response = await axios.get(
                `${BASE_URL}${GET_DECORATION_BY_NAME_PANEL}${encodeURIComponent(
                    designName.trim()
                )}`
            );

            const products = response.data?.data || [];

            setProductSuggestions(products);

            if (products.length > 0) {
                setShowProductDropdown(true);
            } else {
                setDishNameError("No decoration found");
            }
        } catch (err) {
            console.error("Decoration search error:", err);
            setProductSuggestions([]);
            setShowProductDropdown(false);
            setDishNameError(
                err.response?.data?.message || "Failed to search decorations"
            );
        } finally {
            setSearchingProducts(false);
        }
    };

    // Decoration input change
    const handleProductInputChange = (e) => {
        setDesignName(e.target.value);
        setIsProductSelected(false);
        setProductSuggestions([]);
        setShowProductDropdown(false);
        setDishNameError("");
    };

    // Reopen suggestions on input click
    const handleProductInputClick = () => {
        if (productSuggestions.length > 0 && !isProductSelected) {
            setShowProductDropdown(true);
        }
    };

    // Decoration image URL
    const getProductImageUrl = (item) => {
        const fileName = item?.featured_images?.[0]?.fileName;

        if (!fileName) return "";

        const imageName = fileName.split(".")[0] + ".webp";

        return `https://horaservices.com/api/uploads/compressed_webp/${encodeURIComponent(
            imageName
        )}`;
    };

    // Close decoration dropdown on outside click
    useEffect(() => {
        const handleOutsideClick = (event) => {
            if (
                productDropdownRef.current &&
                !productDropdownRef.current.contains(event.target)
            ) {
                setShowProductDropdown(false);
            }
        };

        document.addEventListener("mousedown", handleOutsideClick);

        return () => {
            document.removeEventListener("mousedown", handleOutsideClick);
        };
    }, []);


    useEffect(() => {
        fetchDesignImages();
    }, [fetchDesignImages]);

    // Close dropdown when clicking outside
    useEffect(() => {
        const handleOutsideClick = (event) => {
            if (
                dropdownRef.current &&
                !dropdownRef.current.contains(event.target)
            ) {
                setShowItemDropdown(false);
            }
        };

        document.addEventListener("mousedown", handleOutsideClick);

        return () => {
            document.removeEventListener("mousedown", handleOutsideClick);
        };
    }, []);

    // Toggle item checkbox
    const toggleItem = (item) => {
        setSelectedItems((prev) =>
            prev.includes(item)
                ? prev.filter((value) => value !== item)
                : [...prev, item]
        );
    };

    // Apply all filters
    const handleSearch = (e) => {
        e.preventDefault();

        setShowItemDropdown(false);
        setPage(1);

        setAppliedFilters({
            orderId: orderId.trim(),
            designName: designName.trim(),
            itemNames: [...selectedItems],
        });
    };

    // Reset filters
    const handleReset = () => {
        setOrderId("");
        setDesignName("");
        setSelectedItems([]);
        setShowItemDropdown(false);
        setPage(1);

        setAppliedFilters({
            orderId: "",
            designName: "",
            itemNames: [],
        });
    };

    // Image URL
    const getImageUrl = (imageName) => {
        if (!imageName) return "";

        if (
            imageName.startsWith("http://") ||
            imageName.startsWith("https://")
        ) {
            return imageName;
        }

        return `${IMAGE_BASE_URL.replace(/\/$/, "")}/${imageName.replace(/^\//, "")}`;
    };

    // Open delete popup
    const openDeletePopup = (orderId, imageName, itemKey, imageField) => {
        setDeleteTarget({
            orderId,
            imageName,
            itemKey,
            imageField,
        });

        setDeletePopup(true);
    };

    // Close delete popup
    const closeDeletePopup = () => {
        if (deleting) return;

        setDeletePopup(false);
        setDeleteTarget(null);
    };

    // Delete image
    const handleDeleteImage = async () => {
        if (!deleteTarget || deleting) return;

        try {
            setDeleting(true);

            const response = await axios.post(DELETE_API_URL, {
                orderId: deleteTarget.orderId,
                imageName: deleteTarget.imageName,
                itemKey: deleteTarget.itemKey,
                imageField: deleteTarget.imageField,
            });

            if (response.data.success) {
                setDeletePopup(false);
                setDeleteTarget(null);

                await fetchDesignImages();

                alert("Image deleted successfully");
            } else {
                alert(response.data.message || "Image deletion failed");
            }

        } catch (err) {
            console.error("Delete image error:", err);

            alert(
                err.response?.data?.message ||
                "Failed to delete image"
            );

        } finally {
            setDeleting(false);
        }
    };

    // Render image section
    const renderImageSection = (
        title,
        images,
        type,
        orderMongoId,
        imageField
    ) => {
        const imageEntries = (images || []).flatMap((entry) =>
            (entry.v || []).map((imageName) => ({
                itemName: entry.k,
                imageName,
            }))
        );

        return (
            <section className="design-image-section">
                <div className="design-section-heading">
                    <h3>{title}</h3>
                    <span>{imageEntries.length} Images</span>
                </div>

                {imageEntries.length === 0 ? (
                    <p className="design-empty">
                        No {type.toLowerCase()} images found.
                    </p>
                ) : (
                    <div className="design-image-grid">
                        {imageEntries.map((image, index) => (
                            <div
                                className="design-image-card"
                                key={`${image.imageName}-${index}`}
                            >
                                <div
                                    className="design-image-wrapper"
                                    onClick={() =>
                                        setPreviewImage(
                                            getImageUrl(image.imageName)
                                        )
                                    }
                                >
                                    <Image
                                        src={getImageUrl(image.imageName)}
                                        alt={image.itemName}
                                        fill
                                        unoptimized
                                        sizes="(max-width: 600px) 50vw, 220px"
                                    />
                                </div>

                                <div className="design-image-info">
                                    <strong>{image.itemName}</strong>

                                    <button
                                        type="button"
                                        className="design-delete-btn"
                                        onClick={(e) => {
                                            e.preventDefault();
                                            e.stopPropagation();

                                            openDeletePopup(
                                                orderMongoId,
                                                image.imageName,
                                                image.itemName,
                                                imageField
                                            );
                                        }}
                                    >
                                        Delete
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </section>
        );
    };

    return (
        <div className="design-images-page">

            {/* Header */}
            <div className="design-page-header">
                <div>
                    <h1>Design Images</h1>
                    <p>
                        View verified and unverified design images across all orders.
                    </p>
                </div>

                <div className="design-total">
                    <strong>{total}</strong>
                    <span>Orders</span>
                </div>
            </div>

            {/* Filters */}
            <div className="design-filter-box">
                <form onSubmit={handleSearch}>
                    <div className="design-filter-row">

                        {/* Order ID */}
                        <div className="design-filter-field order-filter-field">
                            <label>Order ID</label>

                            <input
                                type="text"
                                inputMode="numeric"
                                maxLength={5}
                                placeholder="XXXXX"
                                value={orderId}
                                onChange={(e) => {
                                    const value = e.target.value.replace(/\D/g, "");
                                    setOrderId(value);
                                }}
                            />
                        </div>


                        {/* Decoration Name Autocomplete */}
                        <div className="design-filter-field design-name-field">
                            <label htmlFor="dishName">Decoration Name</label>

                            <div className="product-search-wrapper" ref={productDropdownRef}>
                                <div className="product-input-row">
                                    <input
                                        type="text"
                                        id="dishName"
                                        className="product-input"
                                        value={designName}
                                        onChange={handleProductInputChange}
                                        onClick={handleProductInputClick}
                                        placeholder="Enter decoration name"
                                        autoComplete="off"
                                    />

                                    {!isProductSelected && (
                                        <button
                                            type="button"
                                            className="orderCheck-btn"
                                            onClick={fetchProducts}
                                            disabled={searchingProducts || !designName.trim()}
                                        >
                                            {searchingProducts ? "Searching..." : "Continue"}
                                        </button>
                                    )}
                                </div>

                                {dishNameError && (
                                    <p className="decoration-search-error">
                                        {dishNameError}
                                    </p>
                                )}

                                {/* Decoration Suggestions */}
                                {showProductDropdown && productSuggestions.length > 0 && (
                                    <div className="product-suggestions-dropdown">
                                        {productSuggestions.map((item) => (
                                            <div
                                                key={item._id}
                                                className="product-suggestion-item"
                                                onMouseDown={(e) => {
                                                    e.preventDefault();

                                                    setDesignName(item.name);
                                                    setIsProductSelected(true);
                                                    setShowProductDropdown(false);
                                                    setDishNameError("");
                                                }}
                                            >
                                                <div className="product-suggestion-image-wrapper">
                                                    {getProductImageUrl(item) ? (
                                                        <img
                                                            src={getProductImageUrl(item)}
                                                            alt={item.name || "Decoration"}
                                                            className="product-suggestion-image"
                                                            onError={(e) => {
                                                                e.currentTarget.style.display = "none";
                                                            }}
                                                        />
                                                    ) : (
                                                        <div className="product-image-placeholder">
                                                            No Image
                                                        </div>
                                                    )}
                                                </div>

                                                <div className="product-suggestion-details">
                                                    <div className="product-suggestion-name">
                                                        {item.name}
                                                    </div>

                                                    {item.price !== undefined &&
                                                        item.price !== null && (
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
                        </div>

                        {/* Item Dropdown */}
                        <div className="design-filter-field item-filter-field">
                            <label>Design Item</label>

                            <div
                                className="design-dropdown-wrapper"
                                ref={dropdownRef}
                            >
                                <button
                                    type="button"
                                    className="design-dropdown-trigger"
                                    onClick={() =>
                                        setShowItemDropdown((prev) => !prev)
                                    }
                                >
                                    <span>
                                        {selectedItems.length
                                            ? `${selectedItems.length} items selected`
                                            : "Select design items"}
                                    </span>

                                    <span className="design-dropdown-arrow">
                                        {showItemDropdown ? "▲" : "▼"}
                                    </span>
                                </button>

                                {showItemDropdown && (
                                    <div className="design-dropdown-menu">
                                        <div className="design-dropdown-header">
                                            <span>Select Items</span>
                                        </div>

                                        {ITEMS.map((item) => (
                                            <label
                                                key={item}
                                                className="design-dropdown-option"
                                            >
                                                <input
                                                    type="checkbox"
                                                    checked={selectedItems.includes(item)}
                                                    onChange={() => {
                                                        toggleItem(item);
                                                        setShowItemDropdown(false);
                                                    }}
                                                />

                                                <span>{item}</span>
                                            </label>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>


                        {/* Share Link */}
                        {shareLink && (
                            <div className="design-filter-field item-filter-field">
                                <label>Share Design Images Link</label>

                                <div className="design-share-link-row">
                                    <input
                                        type="text"
                                        value={shareLink}
                                        readOnly
                                        onClick={(e) => e.target.select()}
                                    />

                                    <button
                                        type="button"
                                        onClick={handleCopyLink}
                                    >
                                        {copied ? "Copied!" : "Copy Link"}
                                    </button>
                                </div>
                            </div>
                        )}

                    </div>

                    {/* Selected item chips */}
                    {selectedItems.length > 0 && (
                        <div className="design-selected-items">
                            {selectedItems.map((item) => (
                                <span key={item} className="design-selected-chip">
                                    {item}

                                    <button
                                        type="button"
                                        onClick={() => toggleItem(item)}
                                    >
                                        ×
                                    </button>
                                </span>
                            ))}
                        </div>
                    )}

                    {/* Actions */}
                    <div className="design-filter-actions">
                        <button
                            type="submit"
                            className="design-search-btn"
                        >
                            Search
                        </button>

                        <button
                            type="button"
                            className="design-reset-btn"
                            onClick={handleReset}
                        >
                            Reset
                        </button>
                    </div>

                </form>
            </div>


            {/* Orders */}
            {loading ? (
                <div className="design-message">
                    Loading images...
                </div>
            ) : error ? (
                <div className="design-error">
                    {error}
                </div>
            ) : orders.length === 0 ? (
                <div className="design-message">
                    No design images found.
                </div>
            ) : (
                <div className="design-orders-list">
                    {orders.map((order) => (
                        <div
                            className="design-order-card"
                            key={order._id}
                        >
                            <div className="design-order-heading">
                                <h2>
                                    Order ID: {
                                        order.order_id != null
                                            ? Number(order.order_id) + 10800
                                            : "N/A"
                                    }
                                </h2>
                            </div>

                            {renderImageSection(
                                "Verified Images",
                                order.verifiedImages,
                                "Verified",
                                order._id,
                                "itemsVerifiedImages"
                            )}

                            {renderImageSection(
                                "Unverified Images",
                                order.unverifiedImages,
                                "Unverified",
                                order._id,
                                "itemsUnverifiedImages"
                            )}
                        </div>
                    ))}
                </div>
            )}

            {/* Pagination */}
            {!loading && totalPages > 0 && (
                <div className="design-pagination">
                    <button
                        disabled={page <= 1}
                        onClick={() => setPage((prev) => prev - 1)}
                    >
                        Previous
                    </button>

                    <span>
                        Page {page} of {totalPages}
                    </span>

                    <button
                        disabled={page >= totalPages}
                        onClick={() => setPage((prev) => prev + 1)}
                    >
                        Next
                    </button>
                </div>
            )}

            {/* Image Preview */}
            {previewImage && (
                <div
                    className="design-preview-overlay"
                    onClick={() => setPreviewImage(null)}
                >
                    <button
                        className="design-preview-close"
                        onClick={() => setPreviewImage(null)}
                    >
                        ×
                    </button>

                    <img
                        src={previewImage}
                        alt="Design preview"
                        onClick={(e) => e.stopPropagation()}
                    />
                </div>
            )}

            {/* Delete Confirmation Popup */}
            <CommonPopup
                isOpen={deletePopup}
                onClose={closeDeletePopup}
                heading="Delete Image"
                popupBody={
                    <div>
                        <p>
                            Are you sure you want to delete this image?
                        </p>

                        {deleteTarget && (
                            <div className="delete-image-details">
                                <strong>{deleteTarget.itemKey}</strong>
                                <p>{deleteTarget.imageName}</p>
                            </div>
                        )}
                    </div>
                }
                buttonText={deleting ? "Deleting..." : "Confirm Delete"}
                mainButtonAction={handleDeleteImage}
                disabled={deleting}
            />

        </div>
    );
}
