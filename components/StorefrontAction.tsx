import React from 'react';

export type StorefrontActionVariant = 'primary' | 'whatsapp';

const VARIANT_CLASSES: Record<StorefrontActionVariant, string> = {
  primary:
    'bg-brand-gold hover:bg-brand-gold-hover active:bg-brand-gold-active text-white border border-transparent transition-all duration-200 disabled:bg-stone-300 disabled:text-stone-500 disabled:cursor-not-allowed',
  whatsapp:
    'bg-whatsapp-bg hover:bg-whatsapp-bg-hover active:bg-whatsapp-bg-hover text-white border border-transparent transition-all duration-200 ease-out',
};

export function getStorefrontActionClasses(
  variant: StorefrontActionVariant = 'primary',
  className?: string
): string {
  return className
    ? `${VARIANT_CLASSES[variant]} ${className}`
    : VARIANT_CLASSES[variant];
}

type StorefrontActionButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: StorefrontActionVariant;
  href?: undefined;
};

type StorefrontActionLinkProps = React.AnchorHTMLAttributes<HTMLAnchorElement> & {
  variant?: StorefrontActionVariant;
  href: string;
};

export type StorefrontActionProps =
  | StorefrontActionButtonProps
  | StorefrontActionLinkProps;

export default function StorefrontAction(props: StorefrontActionProps) {
  if (typeof props.href === 'string') {
    const { variant = 'primary', className, children, ...anchorProps } = props;
    return (
      <a
        {...anchorProps}
        className={getStorefrontActionClasses(variant, className)}
      >
        {children}
      </a>
    );
  }

  const {
    variant = 'primary',
    className,
    type = 'button',
    children,
    ...buttonProps
  } = props;
  return (
    <button
      type={type}
      {...buttonProps}
      className={getStorefrontActionClasses(variant, className)}
    >
      {children}
    </button>
  );
}
