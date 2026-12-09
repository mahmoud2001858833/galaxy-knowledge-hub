
import type { Config } from "tailwindcss";

export default {
	darkMode: ["class"],
	content: [
		"./pages/**/*.{ts,tsx}",
		"./components/**/*.{ts,tsx}",
		"./app/**/*.{ts,tsx}",
		"./src/**/*.{ts,tsx}",
	],
	prefix: "",
	theme: {
		container: {
			center: true,
			padding: '2rem',
			screens: {
				'2xl': '1400px'
			}
		},
		extend: {
			colors: {
				border: 'hsl(var(--border))',
				input: 'hsl(var(--input))',
				ring: 'hsl(var(--ring))',
				background: 'hsl(var(--background))',
				foreground: 'hsl(var(--foreground))',
				primary: {
					DEFAULT: 'hsl(var(--primary))',
					foreground: 'hsl(var(--primary-foreground))'
				},
				secondary: {
					DEFAULT: 'hsl(var(--secondary))',
					foreground: 'hsl(var(--secondary-foreground))'
				},
				destructive: {
					DEFAULT: 'hsl(var(--destructive))',
					foreground: 'hsl(var(--destructive-foreground))'
				},
				muted: {
					DEFAULT: 'hsl(var(--muted))',
					foreground: 'hsl(var(--muted-foreground))'
				},
				accent: {
					DEFAULT: 'hsl(var(--accent))',
					foreground: 'hsl(var(--accent-foreground))'
				},
				popover: {
					DEFAULT: 'hsl(var(--popover))',
					foreground: 'hsl(var(--popover-foreground))'
				},
				card: {
					DEFAULT: 'hsl(var(--card))',
					foreground: 'hsl(var(--card-foreground))'
				},
				success: 'hsl(var(--success))',
				warning: 'hsl(var(--warning))',
				gold: {
					DEFAULT: 'hsl(var(--gold))',
					foreground: 'hsl(var(--gold-foreground))'
				},
				paper: 'hsl(var(--paper))',
				brand: {
					from: 'hsl(var(--brand-from))',
					to: 'hsl(var(--brand-to))'
				},
				sidebar: {
					DEFAULT: 'hsl(var(--sidebar-background))',
					foreground: 'hsl(var(--sidebar-foreground))',
					primary: 'hsl(var(--sidebar-primary))',
					'primary-foreground': 'hsl(var(--sidebar-primary-foreground))',
					accent: 'hsl(var(--sidebar-accent))',
					'accent-foreground': 'hsl(var(--sidebar-accent-foreground))',
					border: 'hsl(var(--sidebar-border))',
					ring: 'hsl(var(--sidebar-ring))'
				},
				space: {
					'cosmic-black': '#1A1F2C',
					'neon-blue': '#33C3F0',
					'deep-purple': '#8B5CF6',
					'vivid-purple': '#9b87f5',
					'bright-blue': '#1EAEDB',
				},
                subject: {
                    'math-primary': '#1EAEDB', // أزرق
                    'math-secondary': '#33C3F0', // أزرق فاتح
                    'chemistry-primary': '#9b87f5', // بنفسجي
                    'chemistry-secondary': '#8B5CF6', // بنفسجي داكن
                    'physics-primary': '#9b87f5', // مزيج من الأزرق والبنفسجي
                    'physics-secondary': '#7E69AB', // بنفسجي متوسط
                    'biology-primary': '#10B981', // أخضر
                    'biology-secondary': '#059669',  // أخضر داكن
                },
                physics: {
                    '50': '#F5F3FF',
                    '100': '#EDE9FE',
                    '200': '#DDD6FE',
                    '300': '#C4B5FD',
                    '400': '#A78BFA',
                    '500': '#8B5CF6',
                    '600': '#7C3AED',
                    '700': '#6D28D9',
                    '800': '#5B21B6',
                    '900': '#4C1D95',
                },
                chemistry: {
                    '50': '#ECFDF5',
                    '100': '#D1FAE5',
                    '200': '#A7F3D0',
                    '300': '#6EE7B7',
                    '400': '#34D399',
                    '500': '#10B981',
                    '600': '#059669',
                    '700': '#047857',
                    '800': '#065F46',
                    '900': '#064E3B',
                },
                biology: {
                    '50': '#F0FDF4',
                    '100': '#DCFCE7',
                    '200': '#BBF7D0',
                    '300': '#86EFAC',
                    '400': '#4ADE80',
                    '500': '#22C55E',
                    '600': '#16A34A',
                    '700': '#15803D',
                    '800': '#166534',
                    '900': '#14532D',
                },
                mathematics: {
                    '50': '#FFFBEB',
                    '100': '#FEF3C7',
                    '200': '#FDE68A',
                    '300': '#FCD34D',
                    '400': '#FBBF24',
                    '500': '#F59E0B',
                    '600': '#D97706',
                    '700': '#B45309',
                    '800': '#92400E',
                    '900': '#78350F',
                }
			},
			borderRadius: {
				lg: 'var(--radius)',
				md: 'calc(var(--radius) - 2px)',
				sm: 'calc(var(--radius) - 4px)'
			},
			keyframes: {
				'accordion-down': {
					from: { height: '0' },
					to: { height: 'var(--radix-accordion-content-height)' }
				},
				'accordion-up': {
					from: { height: 'var(--radix-accordion-content-height)' },
					to: { height: '0' }
				},
				'float': {
					'0%, 100%': { transform: 'translateY(0)' },
					'50%': { transform: 'translateY(-10px)' }
				},
				'pulse-glow': {
					'0%, 100%': { opacity: '0.7' },
					'50%': { opacity: '1' }
				},
				'spin-slow': {
					'0%': { transform: 'rotate(0deg)' },
					'100%': { transform: 'rotate(360deg)' }
				},
				'startwinkle': {
					'0%, 100%': { opacity: '0.2' },
					'50%': { opacity: '1' }
				},
                'gradient-flow': {
                    '0%, 100%': { backgroundPosition: '0% 50%' },
                    '50%': { backgroundPosition: '100% 50%' },
                }
			},
			animation: {
				'accordion-down': 'accordion-down 0.2s ease-out',
				'accordion-up': 'accordion-up 0.2s ease-out',
				'float': 'float 3s ease-in-out infinite',
				'pulse-glow': 'pulse-glow 2s ease-in-out infinite',
				'spin-slow': 'spin-slow 15s linear infinite',
				'startwinkle': 'startwinkle 4s ease-in-out infinite',
                'gradient-flow': 'gradient-flow 5s ease infinite'
			},
			backgroundImage: {
				'space-gradient': 'linear-gradient(to bottom right, #1A1F2C, #2D1B4E)',
                'cosmic-gradient': 'radial-gradient(circle at top right, rgba(124, 58, 237, 0.3), transparent 70%), radial-gradient(circle at bottom left, rgba(56, 189, 248, 0.3), transparent 70%), #0c0a20',
			},
            boxShadow: {
                'neon-blue': '0 0 15px rgba(56, 189, 248, 0.5)',
                'neon-purple': '0 0 15px rgba(124, 58, 237, 0.5)',
                'neon-green': '0 0 15px rgba(34, 197, 94, 0.5)',
                'neon-amber': '0 0 15px rgba(245, 158, 11, 0.5)',
            }
		}
	},
	plugins: [require("tailwindcss-animate")],
} satisfies Config;
