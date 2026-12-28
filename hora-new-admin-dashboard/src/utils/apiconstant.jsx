export const BASE_URL = 'https://horaservices.com';
// Guest QR (photographer T-shirt QR) uses the same backend as the rest of the dashboard.
export const GUEST_QR_API = BASE_URL;
export const IMAGE_BASE_URL = "https://horaservices.com/api/uploads";
export const MEDIA_PROCESSING_BASE_URL = 'https://horaservices.com/media-api';
export const GET_DECORATION_BY_NAME = '/api/Decoration/searchByName/';
export const GET_DECORATION_BY_NAME_PANEL = '/api/Decoration/panel-searchByName/';
export const CONFIRM_ORDER_ENDPOINT = "/api/order/add";
export const SAVE_LOCATION_ENDPOINT='/api/admin/address/editByUserIDAdmin';
export const ADMIN_USER_DETAILS="/api/admin/getUserDetails/";
export const GET_USER_BY_ID = "/api/user/user-details";
export const MEDIA_WORKER_URL = "https://horaservices.com/media-api";
export const ADMIN_ORDER_LIST="/api/admin/adminOrderList";
export const GET_MEAL_DISH_ENDPOINT = "/api/user/getMealDish";
export const API_SUCCESS_CODE = 200;
export const GET_PHOTOGRAPHY_BY_NAME = "/api/photography/searchByTag/";
export const ADMIN_USER_LIST = '/api/admin/admin_user_list';
export const ADMIN_USER_SIGNUP = '/api/admin/user_signup';

export const ACCEPT_ORDER = "/api/order/acceptOrder";
export const PRODUCT_TYPE = "/api/configuration/admin_configuration_list_all";
export const PRODUCT_MEAL_TYPE = "/api/meals/admin_meals_list";
export const IMAGE_UPLOAD = "/api/decoration_image_upload";
export const ADD_DECORATION_PRODUCT = "/api/dish/decoration/add";
export const EDIT_DECORATION_PRODUCT = "/api/decoration/edit";
export const EDIT_PHOTOGRAPHY_PRODUCT = "/api/photography/edit";
export const ADD_PHOTOGRAPHY_PRODUCT = "/api/photography/add";
export const ORDER_EDIT = "/api/order/edit";
export const DRIVE_FOLDER_UPLOAD="/api/photo/drive/import-drive-folder"
export const UPLOAD_DRIVE_TO_ORDER="/api/photo/drive/add-order-drive-link"
export const SAVE_CALL_CHECKLIST = '/api/order/save-call-checklist';
export const UPDATE_CALL_CHECKLIST = '/api/order/edit-call-checklist';
export const MULTI_IMAGE_UPLOAD = '/api/multiple_image_upload'
export const DELETE_CHECKLIST_IMAGE =  '/api/order/delete-callchecklist-image'
export const ACTUAL_IMAGE_BY_NAME="/api/decoration/decorations/"
export const SUPPLIER_PERSONALDETAILS_UPDATE = "api/users/supplier_personal_details_update";

// Food Packages APIs
export const CREATE_FOOD_PACKAGE = "/api/food-package/createFoodPackage";
export const GET_FOOD_PACKAGES = "/api/food-package/admin_food_packages_list";
export const UPDATE_FOOD_PACKAGE = "/api/food-package/updateFoodPackage";
export const ADD_DISH_TO_PACKAGE = "/api/food-package/addDishToPackage";
export const GET_DISHES_FOR_PACKAGE ='/api/dish/getAllDishesList';
export const REMOVE_DISH_FROM_PACKAGE = "/api/food-package/removeDishFromPackage";

// Celebration Boosters APIs
export const CREATE_CELEBRATION_BOOSTER = '/api/celebration-booster/createCelebrationBooster';
export const UPDATE_CELEBRATION_BOOSTER = '/api/celebration-booster/updateCelebrationBooster';
export const GET_CELEBRATION_BOOSTERS = '/api/celebration-booster/adminCelebrationBoosterList';
export const GET_CELEBRATION_BOOSTERS_BY_NAME = '/api/celebration-booster/getCelebrationBoosterByName';

// Decoration Material List APIs
export const GET_DECORATION_MATERIALS = '/api/material-list/admin_material_list';
export const GET_MATERIAL_FILTER_OPTIONS = '/api/material-list/material_filter_options';
export const CREATE_DECORATION_MATERIAL = '/api/material-list/createMaterial';
export const UPDATE_DECORATION_MATERIAL = '/api/material-list/updateMaterial';
export const GET_MATERIAL_FILTER_DATA = "/api/material-list/getMaterialFilterData";

// Wonderland tracking routes
export const GET_WONDERLAND_GLOBAL_STATS = '/api/customer/event/all-tracking';
export const GET_WONDERLAND_LISTING_DATA = '/api/customer/event/admin_all_details';
export const CREATE_WONDERLAND_EVENT = '/api/customer/event/create-event-invite';

// Venue List APIs
export const GET_VENUE_IMAGES = '/api/party-venue/venue-images';
export const UPLOAD_VENUE_MEDIA = '/venue/upload-venue-media';
export const GETVENUE_DETAILS_BY_ID = '/api/party-venue/venue-details';

// Event Dates Tracking APIs
export const GET_EVENT_DATES_LISTING_DATA = '/api/event-dates/list';

// Website search tracking APIs
export const GET_SEARCH_TRACKING_LIST = '/api/search-tracking/tracking-list';
export const GET_SEARCH_TRACKING_STATS = '/api/search-tracking/stats'
export const GET_CITY_TRACKING_LIST = "/api/event-dates/city-tracking-list";
export const GET_CITY_TRACKING_STATS = "/api/event-dates/city-tracking-stats";
export const GET_ERROR_LOGS_LIST = "/api/error-log/list";
export const ADD_ADDON = "/api/addon/add";
export const DELETE_ADDON = "/api/addon/delete";
export const EDIT_ADDON = "/api/addon/edit";
export const ADD_THEME = "/api/photography-theme/add";
export const DELETE_THEME = "/api/photography-theme/delete";
export const EDIT_THEME = "/api/photography-theme/edit"
// Snap Capsule backend (visitor tracking + Event Capsules), used by the
// SnapCapsule Tracking page. Override with NEXT_PUBLIC_SNAP_CAPSULE_API_URL
// when building, e.g. http://localhost:5000 for local testing.
export const SNAP_CAPSULE_API_URL = (process.env.NEXT_PUBLIC_SNAP_CAPSULE_API_URL || "https://thesnapcapsule.com").replace(/\/+$/, "");
export const GET_TEMPLATES_BY_ID = "/api/photo/templates";
export const UPLOAD_TEMPLATE_ENDPOINT = "/api/photo/upload-template";
export const UPDATE_TEMPLATE_ENDPOINT = "/api/photo/update-template";
export const TEMPLATE_ASSESTS_URL_BASE = `${BASE_URL}/api/template-assets/templates`;
export const GET_INVOICE_LIST = '/api/invoices';
export const GET_INVOICE_BY_ORDER = '/api/invoices/order';
