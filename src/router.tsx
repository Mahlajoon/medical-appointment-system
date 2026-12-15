import {
  createContext,
  useContext,
  useEffect,
  useState,
  type AnchorHTMLAttributes,
  type ReactNode,
} from 'react';

// Minimal hash-based router: works everywhere, no server config needed.

function currentPath(): string {
  const h = window.location.hash.replace(/^#/, '');
  return h === '' ? '/' : h;
}

const RouteContext = createContext<string>('/');

export function RouterProvider({ children }: { children: ReactNode }) {
  const [path, setPath] = useState(currentPath);

  useEffect(() => {
    const onHash = () => setPath(currentPath());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  return <RouteContext.Provider value={path}>{children}</RouteContext.Provider>;
}

export function useNavigate() {
  return (to: string) => {
    window.location.hash = to;
    window.scrollTo({ top: 0 });
  };
}

export function useRoute() {
  return useContext(RouteContext);
}

export function useParams(): Record<string, string> {
  const path = useRoute();
  const parts = path.split('/').filter(Boolean);
  // /doctors/:id
  if (parts[0] === 'doctors' && parts[1]) return { id: parts[1] };
  return {};
}

type LinkProps = AnchorHTMLAttributes<HTMLAnchorElement> & { to: string };

export function Link({ to, children, ...rest }: LinkProps) {
  return (
    <a href={`#${to}`} {...rest}>
      {children}
    </a>
  );
}

type NavLinkProps = LinkProps & {
  className?: string | ((props: { isActive: boolean }) => string);
  end?: boolean;
};

export function NavLink({ to, className, end, children, ...rest }: NavLinkProps) {
  const path = useRoute();
  const isActive = end ? path === to : path === to || path.startsWith(to + '/');
  const cls =
    typeof className === 'function' ? className({ isActive }) : className;
  return (
    <a href={`#${to}`} className={cls} {...rest}>
      {children}
    </a>
  );
}
