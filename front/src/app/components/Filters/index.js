import { arrayOf, func, string } from 'prop-types';
import cn from 'classnames';

import SlideDown from '#components/SlideDown';
import CheckboxFilter from '#components/FilterButton/components/CheckboxFilter';
import { checkbox } from '#propTypes/filters';
import SearchBar from '#components/SearchBar';

import { useFilters } from './hooks';

function Filters({ filters, filterFiles, onSelect, containerClassName, onCloseFilters, ...props }) {
  const onFilterChange = useFilters(filterFiles, onSelect);

  return (
    <div className="z-20 flex w-full flex-row gap-7 self-stretch">
      {filters.map(
        ({
          label,
          innerContainerClassName,
          searchPlaceholder,
          searchValue,
          setSearchValue,
          ...filterProps
        }) => (
          <SlideDown
            closeOnClickOutside
            key={label}
            label={label}
            containerClassName={cn('relative h-9 items-center', containerClassName)}
            borderColor="border-primary-300"
            titleContainerClassName="h-9 relative z-50 border-[1.5px] border-neutral-500 px-4 py-1 rounded-md flex flex-row items-center justify-between gap-2"
            titleClassName="!m-0 !font-normal !text-neutral-700"
            innerContainerClassName={cn(
              'w-full px-4 bg-white rounded-b-md border-x-[1.5px] border-b-[1.5px] border-primary-300 -mt-1 !overflow-x-hidden',
              innerContainerClassName
            )}
            innerContainerHiddenClassName="hidden"
            onHide={onCloseFilters}
            defaultValue={false}>
            {searchPlaceholder && (
              <SearchBar
                className="my-3 bg-black"
                value={searchValue}
                onChange={setSearchValue}
                placeholder={searchPlaceholder}
              />
            )}
            <CheckboxFilter containerClassName="mt-2" onSelect={onFilterChange} {...props} {...filterProps} />
          </SlideDown>
        )
      )}
    </div>
  );
}

Filters.propTypes = {
  containerClassName: string,
  filterFiles: func,
  filters: arrayOf(checkbox),
  searchValue: string,
  setSearchValue: func,
  onCloseFilters: func,
  onSelect: func
};

export default Filters;
