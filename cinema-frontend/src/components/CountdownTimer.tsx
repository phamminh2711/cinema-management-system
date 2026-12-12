'use client';

import React, { useEffect, useState } from 'react';
import { Timer } from 'lucide-react';

interface CountdownTimerProps {
    expiresAt: string | null;
    onExpire: () => void;
}

export default function CountdownTimer({ expiresAt, onExpire }: CountdownTimerProps) {
    const [secondsLeft, setSecondsLeft] = useState<number>(0);

    useEffect(() => {
        if (!expiresAt) {
            setSecondsLeft(0);
            return;
        }

        const updateTimer = () => {
            const diff = Math.floor((new Date(expiresAt).getTime() - Date.now()) / 1000);
            if (diff <= 0) {
                setSecondsLeft(0);
                onExpire();
            } else {
                setSecondsLeft(diff);
            }
        };

        updateTimer();
        const interval = setInterval(updateTimer, 1000);
        return () => clearInterval(interval);
    }, [expiresAt, onExpire]);

    if (!expiresAt || secondsLeft <= 0) return null;

    const mins = Math.floor(secondsLeft / 60);
    const secs = secondsLeft % 60;
    const isUrgent = secondsLeft <= 60;

    return (
        <div
            className={`flex items-center justify-between rounded-xl border px-4 py-3 ${
                isUrgent
                    ? 'animate-pulse border-rose-500 bg-rose-500/15 text-rose-300'
                    : 'border-[#F59E0B]/40 bg-[#F59E0B]/10 text-[#F59E0B]'
            }`}
        >
            <div className="flex items-center gap-2 text-xs font-medium">
                <Timer className="h-4 w-4" />
                <span>Thời gian giữ ghế còn lại:</span>
            </div>
            <span className="font-mono text-lg font-extrabold tracking-wider">
        {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
      </span>
        </div>
    );
}