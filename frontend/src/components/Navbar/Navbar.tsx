
"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
import { Menu, X, ChevronDown, User } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { usePathname } from 'next/navigation';
import { Avatar } from 'antd';
import { useUser } from '../lib/auth';


const mobileMenuContainerVariants = {
  hidden: { x: '-100%', transition: { type: 'tween' as const, ease: [0.42, 0, 0.58, 1], duration: 0.3 } },
  visible: { x: '0%', transition: { type: 'tween' as const, ease: [0.42, 0, 0.58, 1], duration: 0.3 } },
};

const Navbar: React.FC = () => {
  const { userEmail } = useUser();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isHoveringSolutions, setIsHoveringSolutions] = useState(false);
  const [showNavbar, setShowNavbar] = useState(true);
  const [lastScrollY, setLastScrollY] = useState(0);
  const [navbarBg, setNavbarBg] = useState("");
  const [navbarHeight, setNavbarHeight] = useState(0);
  const [profilePicture, setProfilePicture] = useState<string>('');

  const pathname = usePathname();
  const isCandidateDashboard = pathname.startsWith('/candidate/');

  useEffect(() => {
    const fetchProfilePicture = async () => {
      if (!userEmail || !isCandidateDashboard) return;

      try {
        const response = await fetch(`/api/user/candidateprofile?email=${encodeURIComponent(userEmail)}`, {
          method: 'GET',
          credentials: 'include',
        });
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.error || 'Failed to fetch user data');
        }
        setProfilePicture(data.user.profilePicture || '');
        console.log('Fetched profile picture:', {
          email: userEmail,
          profilePicture: data.user.profilePicture ? 'Present' : 'Absent',
        });
      } catch (err: any) {
        console.error('Error fetching profile picture:', err.message);
      }
    };

    fetchProfilePicture();
  }, [userEmail, isCandidateDashboard]);

  useEffect(() => {
    const navbarElement = document.querySelector('nav.fixed-navbar') as HTMLElement | null;
    if (navbarElement) {
      setNavbarHeight(navbarElement.offsetHeight);
    }
    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      const scrollingDown = currentScrollY > lastScrollY;

      setShowNavbar(!scrollingDown || currentScrollY < 50);
      setLastScrollY(currentScrollY);

      setNavbarBg(
        currentScrollY > 30 ? "bg-card/70 backdrop-blur-md" : "bg-card"
      );
    };
    window.addEventListener("scroll", handleScroll);
    window.addEventListener('resize', () => {
      const currentNavbarElement = document.querySelector('nav.fixed-navbar') as HTMLElement | null;
      if (currentNavbarElement) {
        setNavbarHeight(currentNavbarElement.offsetHeight);
      }
    });

    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener('resize', () => {});
    };
  }, [lastScrollY]);

  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [mobileMenuOpen]);

  const handleNavLinkClick = () => {
    setMobileMenuOpen(false);
  };

  const navLinkClass = "relative text-lg group cursor-pointer";
  const underlineSpan = (
    <span className="absolute left-0 -bottom-1 w-0 h-[2px] bg-accent transition-all duration-300 group-hover:w-full"></span>
  );

  const initials = userEmail ? userEmail.charAt(0).toUpperCase() : 'U';

  return (
    <nav
      className={`fixed-navbar ${navbarBg} border-b border-default drop-shadow-md fixed w-full top-0 z-50 shadow-sm transition-transform duration-200 ${
        showNavbar ? "translate-y-0" : "-translate-y-full"
      }`}
    >
      <div className="px-6 md:px-20 max-w-[1440px] mx-auto py-4 flex items-center justify-between">
        <Link
          href="/"
          className="flex text-accent items-center font-semibold space-x-2 h-8 text-2xl !mb-0"
        >
          <motion.img
            src="/Logo/minsurveylogosvg.svg"
            alt="MintSurvey Logo"
            className="object-cover h-[55px] !py-0 !px-0"
            style={{ filter: 'drop-shadow(0 0 2px rgba(0, 0, 0, 0.1))' }}
            initial={{ x: -100, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{
              duration: 0.8,
              ease: 'easeOut',
            }}
          />
        </Link>

        <div className="hidden md:flex items-center gap-6 !pt-4">
          <div
            className="relative"
            onMouseEnter={() => setIsHoveringSolutions(true)}
            onMouseLeave={() => setIsHoveringSolutions(false)}
          >
           

            <div
              className={`absolute left-1/2 -translate-x-1/3 top-[48px] shadow-xl transition-all duration-300 ease-in-out z-40 ${
                isHoveringSolutions ? "opacity-100 visible" : "opacity-0 invisible"
              }`}
            >
              {/* <div className="w-[900px] px-4 pt-8 grid grid-cols-2 gap-x-10 gap-y-2 border-t border-default bg-card">
                {solutionLinks.map(({ href, label }) => (
                  <Link
                    href={href}
                    key={label}
                    className="text-base text-[var(--secondary-color)] hover:text-accent mb-2 hover:font-bold hover:underline cursor-pointer transition"
                  >
                    <span className="relative group-hover:text-accent group-hover:font-bold">
                      {label}
                      <span className="absolute left-0 -bottom-1 w-0 h-[2px] bg-accent transition-all duration-300 group-hover:w-full"></span>
                    </span>
                  </Link>
                ))}
                <div>
                  <Link
                    href="/solution"
                    className="text-accent font-semibold hover:underline cursor-pointer"
                  >
                    All Solutions →
                  </Link>
                </div>
              </div> */}
            </div>
          </div>

          {[
            // { href: "/about", label: "About" },
            { href: "/surveycreator", label: "Design Survey" },
            { href: "/bookdemo", label: "Book Demo" },
            { href: "/pricing", label: "Pricing" },
            // { href: "/requestquote", label: "Request Quote" },
          ].map(({ href, label }) => (
            <Link href={href} key={label} className={navLinkClass}>
              <span className="relative text-[var(--secondary-color)] group-hover:text-accent group-hover:font-bold">
                {label}
                {underlineSpan}
              </span>
            </Link>
          ))}

          <Link
            href="/login"
            className="b1 px-5 py-5"
          >
           Get Free Trial
          </Link>
        </div>

        <div className="md:hidden flex gap-2">
          {isCandidateDashboard && userEmail && (
            <Avatar
              src={profilePicture || undefined}
              icon={!profilePicture ? <User /> : undefined}
              size={32}
              className="w-8 h-8 rounded-full border-2 border-default shadow-sm cursor-pointer"
            >
              {!profilePicture && initials}
            </Avatar>
          )}
          <Link
            href="/login"
            className="b1 text-sm mt-5 border border-accent text-accent rounded hover:bg-light transition"
            onClick={handleNavLinkClick}
          >
            Free Trial
          </Link>
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="icon-default"
          >
            {mobileMenuOpen ? <X size={24} className="mt-5" /> : <Menu size={24} className="mt-5" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial="hidden"
            animate="visible"
            exit="hidden"
            // variants={mobileMenuContainerVariants}
            className="fixed left-0 w-[80%] z-40 md:hidden shadow-lg flex flex-col bg-light"
            style={{ top: navbarHeight, height: `calc(100vh - ${navbarHeight}px)` }}
          >
            {isCandidateDashboard && userEmail && (
              <div className="px-6 py-4 border-b border-default flex items-center gap-4">
                <Avatar
                  src={profilePicture || undefined}
                  icon={!profilePicture ? <User /> : undefined}
                  size={40}
                  className="w-10 h-10 rounded-full border-2 border-default shadow-sm"
                >
                  {!profilePicture && initials}
                </Avatar>
              </div>
            )}
            <div className="flex justify-end p-4 pb-0">
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="text-accent-light hover:text-accent"
              >
                <X size={28} />
              </button>
            </div>

            <div className="px-6 flex-1 flex flex-col pt-0 overflow-y-auto">
              {[
                { href: "/", label: "Home" },
                // { href: "/about", label: "About" },
                // { href: "/brandgrowth", label: "Brand Growth" },
                // { href: "/inspiration", label: "Inspiration" },
                { href: "/pricing", label: "Pricing" },
                // { href: "/requestquote", label: "Request Quote" },
              ].map(({ href, label }) => (
                <Link
                  href={href}
                  key={label}
                  className={`block text-xl mt-5 text-[var(--secondary-color)] hover:text-accent-light hover:font-bold py-2 border-b border-accent ${pathname === href ? 'text-accent' : ''}`}
                  onClick={handleNavLinkClick}
                >
                  {label}
                </Link>
              ))}
{/* 
              <details className="text-xl mt-5">
                <summary className="cursor-pointer py-2 border-b border-accent text-[var(--secondary-color)]">Solutions</summary>
                <div className="ml-4 mt-2 space-y-3 border-l border-accent pl-4">
                  {solutionLinks.map(({ href, label }) => (
                    <Link
                      href={href}
                      key={label}
                      className={`block text-lg text-[var(--secondary-color)] hover:text-accent-light hover:font-bold py-1 border-b border-accent ${pathname === href ? 'text-accent' : ''}`}
                      onClick={handleNavLinkClick}
                    >
                      {label}
                    </Link>
                  ))}
                  <Link
                    href="/solution"
                    className={`text-accent-light font-semibold hover:underline cursor-pointer mt-3 block text-lg py-1 border-b border-accent ${pathname === '/solution' ? 'text-accent' : ''}`}
                    onClick={handleNavLinkClick}
                  >
                    All Solutions →
                  </Link>
                </div>
              </details> */}

              <div className="mt-auto pt-8 text-center text-sm text-secondary">
                <p>© 2025 MintSurvey</p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
};

export default Navbar;