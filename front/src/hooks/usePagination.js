import { useEffect, useState } from 'react';

export const usePagination = ({ firstPage = 1, pageSize, maxPage, files = [], selectedRow }) => {
  const selectedIndex = files?.findIndex(file => file?.id === selectedRow);
  const selectedPage = selectedIndex && Math.ceil((selectedIndex + 1) / pageSize);
  const [currentPage, setCurrentPage] = useState(selectedPage || firstPage);
  const [data, setData] = useState([]);

  useEffect(() => {
    if (selectedPage) {
      setCurrentPage(selectedPage);
    }
  }, [selectedPage]);

  const nextPage = () => setCurrentPage(prevValue => Math.min(maxPage, prevValue + 1));

  const prevPage = () => setCurrentPage(prevValue => Math.max(1, prevValue - 1));

  const jump = page => {
    const pageNumber = Math.max(page, 1);
    setCurrentPage(Math.min(pageNumber, maxPage));
  };

  const getPage = values => setData(values.slice((currentPage - 1) * pageSize, currentPage * pageSize));

  useEffect(() => {
    getPage(files);
  }, [currentPage, files]);

  useEffect(() => {
    if (currentPage > maxPage) {
      setCurrentPage(maxPage);
    }
  }, [maxPage]);

  return {
    data,
    currentPage,
    getPage,
    nextPage,
    prevPage,
    jump
  };
};
