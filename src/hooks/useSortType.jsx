import { useEffect, useState, useRef } from 'react'

const useSortType = () => {
    const styleTypes = ['default', 'asc', 'desc']
    const [styleStatusBar, setStyleStatusBar] = useState(styleTypes[0])

    const changeStyleStatusBar = () => {
        const styleId = styleTypes.indexOf(styleStatusBar) + 1

        if (styleId === styleTypes.length) {
            return setStyleStatusBar(styleTypes[0])
        }
        return setStyleStatusBar(styleTypes[styleId])
    }

    return { styleStatusBar, changeStyleStatusBar }
}

export default useSortType
