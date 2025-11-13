export const getMaxPage = (totalFiles, pageSize) => Math.ceil(Math.max(totalFiles / pageSize, 1));
