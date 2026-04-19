/**
 * Animated background with floating gradient orbs.
 * Subtle, non-distracting, and smooth.
 */
export default function AnimatedBackground() {
    return (
        <div className="fixed inset-0 z-0 overflow-hidden pointer-events-none">
            {/* Base gradient */}
            <div className="absolute inset-0 bg-gradient-to-br from-[#0a0a1a] via-[#111128] to-[#0d0d2b]" />

            {/* Floating gradient orbs */}
            <div
                className="absolute w-[500px] h-[500px] rounded-full opacity-20 animate-float-1"
                style={{
                    background: 'radial-gradient(circle, rgba(139,92,246,0.4) 0%, transparent 70%)',
                    top: '10%',
                    left: '15%',
                    filter: 'blur(60px)',
                }}
            />
            <div
                className="absolute w-[400px] h-[400px] rounded-full opacity-15 animate-float-2"
                style={{
                    background: 'radial-gradient(circle, rgba(59,130,246,0.4) 0%, transparent 70%)',
                    top: '50%',
                    right: '10%',
                    filter: 'blur(60px)',
                }}
            />
            <div
                className="absolute w-[350px] h-[350px] rounded-full opacity-15 animate-float-3"
                style={{
                    background: 'radial-gradient(circle, rgba(20,184,166,0.35) 0%, transparent 70%)',
                    bottom: '10%',
                    left: '40%',
                    filter: 'blur(60px)',
                }}
            />

            {/* Subtle grid overlay */}
            <div
                className="absolute inset-0 opacity-[0.03]"
                style={{
                    backgroundImage: `
            linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px),
            linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)
          `,
                    backgroundSize: '60px 60px',
                }}
            />
        </div>
    )
}
