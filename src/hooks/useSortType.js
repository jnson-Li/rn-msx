import { useEffect, useState, useRef } from 'react'

const useSortType = () => {
    const styleTypes = ['default', 'asc', 'desc']
    const [styleStatusBar, setStyleStatusBar] = useState(styleTypes[0])

    const changeStyleStatusBar = () => {
        const currentIndex = styleTypes.indexOf(styleStatusBar)
        const nextIndex = (currentIndex + 1) % styleTypes.length
        setStyleStatusBar(styleTypes[nextIndex])
    }

    return { styleStatusBar, changeStyleStatusBar }
}

export default useSortType
