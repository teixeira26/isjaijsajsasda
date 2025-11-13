import { forwardRef } from 'react';
import * as AccordionPrimitive from '@radix-ui/react-accordion';
import cn from 'classnames';
import { string } from 'prop-types';

function AccordionContentComponent({ children, className, ...props }, forwardedRef) {
  return (
    <AccordionPrimitive.Content {...props} ref={forwardedRef}>
      <p className={cn('list-none', className)}>{children}</p>
    </AccordionPrimitive.Content>
  );
}

AccordionContentComponent.propTypes = {
  className: string
};

export const AccordionContent = forwardRef(AccordionContentComponent);
