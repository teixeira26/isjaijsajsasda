import { Calendar } from 'react-big-calendar';
import { arrayOf, shape, instanceOf, string, oneOf } from 'prop-types';

import { event } from '#propTypes/event';
import { currentDate } from '#utils/date';
import { EVENT_TYPE } from '#constants/event';

import { ACCESSOR, ALL_VIEWS, FORMATS, LOCALIZER, TRANSLATIONS, VIEWS } from './constants';
import BigCalendarHeader from './components/BigCalendarHeader';
import { taskClassName } from './utils';

function BigCalendar({ events, ...props }) {
  return (
    <Calendar
      events={events}
      localizer={LOCALIZER}
      formats={FORMATS}
      messages={TRANSLATIONS}
      views={ALL_VIEWS}
      defaultView={VIEWS.WEEK}
      startAccessor={ACCESSOR.START}
      endAccessor={ACCESSOR.END}
      eventPropGetter={taskClassName}
      scrollToTime={currentDate()}
      components={{
        header: BigCalendarHeader
      }}
      {...props}
    />
  );
}

BigCalendar.propTypes = {
  events: arrayOf(
    shape({
      ...event,
      start: instanceOf(Date),
      end: instanceOf(Date),
      title: string,
      type: oneOf(Object.values(EVENT_TYPE))
    })
  )
};

BigCalendar.defaultProps = {
  events: []
};

export default BigCalendar;
