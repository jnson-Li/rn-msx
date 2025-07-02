import { useEffect, useState } from 'react'

export const useCountDown = (targetTimestamp) => {
    const [timeLeft, setTimeLeft] = useState(calculateTimeLeft(targetTimestamp))

    useEffect(() => {
        if (timeLeft.total <= 0) return

        const timer = setInterval(() => {
            const updatedTime = calculateTimeLeft(targetTimestamp)
            setTimeLeft(updatedTime)

            if (updatedTime.total <= 0) {
                clearInterval(timer)
            }
        }, 1000)

        return () => clearInterval(timer)
    }, [targetTimestamp, timeLeft.total])

    return {
        days: padZero(timeLeft.days),
        hours: padZero(timeLeft.hours),
        minutes: padZero(timeLeft.minutes),
        seconds: padZero(timeLeft.seconds),
    }
}

const calculateTimeLeft = (targetTimestamp) => {
    const total = Math.max(targetTimestamp - Date.now(), 0)
    const seconds = Math.floor((total / 1000) % 60)
    const minutes = Math.floor((total / 1000 / 60) % 60)
    const hours = Math.floor((total / (1000 * 60 * 60)) % 24)
    const days = Math.floor(total / (1000 * 60 * 60 * 24))

    return { total, days, hours, minutes, seconds }
}

const padZero = (num) => num.toString().padStart(2, '0')
