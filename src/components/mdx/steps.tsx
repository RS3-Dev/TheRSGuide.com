import React from 'react';

import { Card } from '@/components/ui/card';

interface StepsProps {
  children: React.ReactNode;
}

interface StepProps {
  children: React.ReactNode;
  stepNumber?: number;
}

export const Steps: React.FC<StepsProps> = ({ children }) => (
  <Card asChild>
    <ol className="max-w-none list-none divide-y p-0">
      {React.Children.map(children, (child, index) =>
        React.isValidElement<StepProps>(child)
          ? React.cloneElement(child, { stepNumber: index + 1 })
          : child
      )}
    </ol>
  </Card>
);

export const Step: React.FC<StepProps> = ({ children, stepNumber }) => (
  <li className="flex items-baseline gap-4 px-4 py-3">
    <span aria-hidden="true" className="w-4 shrink-0 text-right text-ui font-bold text-primary tabular-nums">
      {stepNumber}
    </span>
    <div className="min-w-0 flex-1 text-ui">{children}</div>
  </li>
);
