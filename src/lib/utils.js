import { clsx } from "clsx"
import { twMerge } from "tailwind-merge"
import { API_URL } from "./constants"

export function cn(...inputs) {
    return twMerge(clsx(inputs))
}

// Get full image URL from relative path
export const getImageUrl = (imagePath) => {
    if (!imagePath) return '';

    // If already a full URL (http/https), return as is
    if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
        return imagePath;
    }

    // Otherwise, construct URL with API base (remove /api from end)
    const BASE_URL = API_URL.replace(/\/api\/?$/, '');

    // Remove leading slash from path if exists
    const cleanPath = imagePath.startsWith('/') ? imagePath : `/${imagePath}`;

    return `${BASE_URL}${cleanPath}`;
};
