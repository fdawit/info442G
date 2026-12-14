// A zip code box and a search button
// Used in the navbar and on the search page

import { useState } from 'react';
import { useLocation } from 'react-router';
import { isFiveDigits } from '../services/foodResources'
import { rememberZip } from '../utils/storage';
import './ZipSearchBar.css'

export default function ZipSearchBar({ id = 'zip-input', initialZip = '', onSearch }) {
    const location = useLocation();
    const [lastKey, setLastKey] = useState(location.key);
    const [zipText, setZipText] = useState(initialZip);
    const [error, setError] = useState('');

    if (lastKey !== location.key) {
        setLastKey(location.key);
        setZipText(initialZip);
        setError('');
    }

    function handleChange(event) {
        const text = event.target.value;
        setZipText(text);

        if (isFiveDigits(text.trim())) {
        setError('');
        rememberZip(text.trim());
        onSearch(text.trim());
        }
    }

    function handleSubmit(event) {
        event.preventDefault()

        const zip = zipText.trim();
        if (!isFiveDigits(zip)) {
            setError('Please enter a 5-digit ZIP code.');
            return;
        }

        setError('')
        rememberZip(zip);
        onSearch(zip)
    }

    return (
        <form className="zip-search" onSubmit={handleSubmit}>
            <label htmlFor={id}>ZIP code</label>
            <input id={id} type="text" inputMode="numeric" value={zipText} onChange={handleChange}/>
            <button type="submit">Search</button>
            {error && <p className="zip-search-error" role="alert">{error}</p>}
        </form>
    );
}
