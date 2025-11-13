import * as Accordion from '@radix-ui/react-accordion';
import i18next from 'i18next';
import { func, shape, string } from 'prop-types';

import { AccordionContent, AccordionTrigger } from '#components/Accordion';
import SearchBar from '#components/SearchBar';
import Checkbox from '#components/Checkbox';
import { errorsPropType } from '#propTypes/errors';

import { useEventsFilter } from './hooks';
import FileBox from './components/FileBox';

function EventsFilter({ register, setValue, getValues, watch, name, events, errors, clearErrors, control }) {
  const { searchValue, setSearchValue, allSelected, setAllSelected, legalCases, areChecked, onCheckCase } =
    useEventsFilter({ name, register, setValue, getValues, watch, events, clearErrors, control });
  return (
    <Accordion.Root type="single" collapsible className="flex flex-col">
      <Accordion.Item value="filter" className="group flex flex-col bg-white">
        <AccordionTrigger className="flex w-full items-start justify-between pb-10 pt-4 font-barlow text-xl font-bold data-[state='open']:pb-8">
          {i18next.t('ScheduleReport:casesFilter')}
        </AccordionTrigger>
        <AccordionContent className="flex flex-col gap-4 pb-[3px] text-base text-neutral-600">
          <SearchBar
            value={searchValue}
            onChange={setSearchValue}
            placeholder={i18next.t('ScheduleReport:searchBar')}
            className="!m-0 !h-auto !w-full"
            showError={!!errors?.[name]?.message}
            error={errors?.[name]?.message}
          />
          <Checkbox
            label={i18next.t('ScheduleReport:selectAll')}
            checked={allSelected}
            onChange={() => setAllSelected(!allSelected)}
            containerClassName="flex flex-row gap-2 py-3"
          />
          {legalCases.map(legalCase => (
            <FileBox
              key={legalCase?.id}
              legalCase={legalCase}
              areChecked={areChecked}
              onCheckCase={onCheckCase}
            />
          ))}
        </AccordionContent>
      </Accordion.Item>
    </Accordion.Root>
  );
}

EventsFilter.propTypes = {
  clearErrors: func,
  control: shape({}),
  errors: errorsPropType,
  events: shape({}),
  getValues: func,
  name: string,
  register: func,
  setValue: func,
  watch: func
};

export default EventsFilter;
