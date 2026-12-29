'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { isNavLinkActive } from '@/lib/nav-matching';

export { isNavLinkActive };

export interface NavLinkProps
  extends Omit<React.ComponentProps<typeof Link>, 'href' | 'className'> {
  href: string;
  exact?: boolean;
  className?: string;
  activeClassName?: string;
  inactiveClassName?: string;
}

export default function NavLink({
  href,
  exact = false,
  className,
  activeClassName,
  inactiveClassName,
  children,
  ...rest
}: NavLinkProps) {
  const pathname = usePathname();
  const isActive = isNavLinkActive(pathname, href, exact);

  const combinedClassName = [
    className,
    isActive ? activeClassName : inactiveClassName,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <Link
      href={href}
      aria-current={isActive ? 'page' : undefined}
      className={combinedClassName || undefined}
      {...rest}
    >
      {children}
    </Link>
  );
}
