import { BASE_URL } from "../utils/apiconstant";

export const getCities = async () => {
    try {
        const response = await fetch(`${BASE_URL}/api/cities/admin`);

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Failed to fetch cities");
        }

        let cities = data.cities || [];

        // if (onlyActive) {
        //     cities = cities.filter((city) => city.isActive);
        // }

        return cities.map((city) => ({
            value: city.name,
            label: city.name,
        }));

    } catch (error) {
        console.error("Get Cities Error:", error);
        throw error;
    }
};