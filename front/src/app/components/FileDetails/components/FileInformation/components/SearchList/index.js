import { arrayOf, bool, func, shape, string } from 'prop-types';
import cn from 'classnames';

import SearchBar from '#components/SearchBar';

import SectionList from './SectionList';
import { useSearchList } from './hooks';

function SearchList({
  isOpen,
  onClose,
  setDisabled,
  containerClassName,
  sections,
  searchPlaceholder,
  ...props
}) {
  const { ref, searchValue, setSearchValue, listSections } = useSearchList({
    isOpen,
    onClose,
    setDisabled,
    sections
  });

  return (
    isOpen && (
      <div
        className={cn(
          'absolute z-50 flex w-[260px] flex-col items-start rounded-lg bg-white pt-2 shadow-[0_5px_10px_0_rgba(20,85,104,0.15)]',
          containerClassName
        )}
        ref={ref}>
        <SearchBar
          className="w-full px-4"
          value={searchValue}
          onChange={setSearchValue}
          placeholder={searchPlaceholder}
        />
        <div className="mt-2 flex max-h-72 w-full flex-col overflow-auto rounded-b-lg border-t border-neutral-300">
          <SectionList sections={listSections} {...props} />
        </div>
      </div>
    )
  );
}

SearchList.propTypes = {
  containerClassName: string,
  isOpen: bool,
  searchPlaceholder: string,
  sections: arrayOf(shape({})),
  setDisabled: func,
  onClose: func
};

export default SearchList;
