import React from 'react';

interface StepsProps {
  children: React.ReactNode;
}

interface StepProps {
  children: React.ReactNode;
}

export const Steps: React.FC<StepsProps> = ({ children }) => {
  return (
    <div className="my-4 overflow-hidden rounded-lg border bg-card">
      <ol className="list-none m-0 p-0">
        {React.Children.map(children, (child, index) => {
          if (React.isValidElement<StepInternalProps>(child)) {
            return React.cloneElement(child, {
              stepNumber: index + 1,
            });
          }
          return child;
        })}
      </ol>
    </div>
  );
};

interface StepInternalProps extends StepProps {
  stepNumber?: number;
}

export const Step: React.FC<StepInternalProps> = ({ children, stepNumber }) => {
  return (
    <li className="flex items-start gap-3 border-b px-4 py-3 last:border-b-0">
      <div className="flex-shrink-0 flex items-center justify-center w-6 h-6 rounded-full bg-primary text-primary-foreground text-sm font-bold">
        {stepNumber}
      </div>
      <div className="flex-1 pt-px text-[.9375rem]">{children}</div>
    </li>
  );
};
