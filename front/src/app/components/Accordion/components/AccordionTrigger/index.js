import { forwardRef } from 'react';
import cn from 'classnames';
import * as AccordionPrimitive from '@radix-ui/react-accordion';
import { string } from 'prop-types';

import { ARROW_SIZE } from '../../constants';

import { ReactComponent as ArrowIcon } from '#assets/arrow-down.svg';

function AccordionTriggerComponent({ children, className, ...props }, forwardedRef) {
  return (
    <AccordionPrimitive.Header className="group">
      <AccordionPrimitive.Trigger className={cn('text-start', className)} {...props} ref={forwardedRef}>
        {children}
        <ArrowIcon
          width={ARROW_SIZE}
          height={ARROW_SIZE}
          className="stroke-neutral-700 transition-all duration-100 ease-in-out group-data-[state=open]:rotate-180"
        />
      </AccordionPrimitive.Trigger>
    </AccordionPrimitive.Header>
  );
}

AccordionTriggerComponent.propTypes = {
  className: string
};

export const AccordionTrigger = forwardRef(AccordionTriggerComponent);
