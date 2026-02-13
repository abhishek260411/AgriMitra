export const formatPrice = (price: number): string => {
    if (typeof price !== 'number' || isNaN(price)) return '₹0';
    // If the number is an integer (e.g., 36.00), show no decimals (36)
    // If it has decimals (e.g., 36.19), show 2 decimal places
    const formatted = price % 1 === 0 ? price.toFixed(0) : price.toFixed(2);
    return `₹${formatted}`;
};
