export const includesSearchValue = (items, search) =>
  items.some(item => item?.toLowerCase()?.includes(search?.toLowerCase()));

export const filterByName = (options, searchValue) =>
  options?.filter(element => {
    const { name, surname, fullName } = element;
    return searchValue?.every(search => includesSearchValue([name, surname, fullName], search));
  });

export const filterSectionByName = (value, sections) =>
  sections?.map(item => {
    const searchValue = value?.split(' ');
    return {
      ...item,
      section: filterByName(item.section, searchValue)
    };
  });
