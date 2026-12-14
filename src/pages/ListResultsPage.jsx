import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import ZipSearchBar from '../components/ZipSearchBar'
import FilterPanel from '../components/FilterPanel';
import SortMenu from '../components/SortMenu';
import ResourceCard from '../components/ResourceCard';
import ResourceMap from '../components/ResourceMap';
import { FOOD_TYPES, hasZipCenter, loadResources, findNearZip, applyFilters, addDistances, sortByDistance, sortByRelevance, isFiveDigits } from '../services/foodResources';
import { rememberZip } from '../utils/storage';
import './ListResultsPage.css';


export default function ListResultsPage() {
    const [allResources, setAllResources] = useState([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState('');
    const [selectedResource, setSelectedResource] = useState(null);
    const [filtersOpen, setFiltersOpen] = useState(false);
    const [searchParams, setSearchParams] = useSearchParams();
    const searchedZip = (searchParams.get('zip') || '').trim();
    const hasValidZip = isFiveDigits(searchedZip);
    const typeParam = searchParams.get('type');
    const foodOption = FOOD_TYPES.find((option) => option.value === typeParam) || FOOD_TYPES[0];
    const foodType = foodOption.value;
    let day = searchParams.get('day') || '';
    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    if (days.indexOf(day) === -1) {
        day = '';
    }
    const isMapView = searchParams.get('view') === 'map';
    let sortBy = searchParams.get("sort");
    if (sortBy !== "relevance") {
        sortBy = "distance";
    }



    //Downloads data once when the page first opens
    useEffect(() => {
        loadResources()
            .then((resources) => setAllResources(resources))
            .catch((error) => setLoadError(error.message))
            .finally(() => setLoading(false));
    }, []);

    function handleApplyFilters(newFoodType, newDay) {
        const parameters = new URLSearchParams(searchParams);
        parameters.set('type', newFoodType);
        parameters.set('day', newDay);
        setSearchParams(parameters, {
            replace: foodType === newFoodType && day === newDay
        });
        setSelectedResource(null);
    }

    function handleSearch(zip) {
        setSelectedResource(null);
        const parameters = new URLSearchParams(searchParams);
        parameters.set("zip", zip);
        setSearchParams(parameters, { replace: zip === searchedZip });
    }

    function handleSort(value) {
        const parameters = new URLSearchParams(searchParams);
        parameters.set("sort", value);
        setSearchParams(parameters);
    }

    function handleView(value) {
        const parameters = new URLSearchParams(searchParams);
        parameters.set("view", value);
        setSearchParams(parameters);
    }

    function handleToggleFilters() {
        setFiltersOpen(!filtersOpen);
    }

    const searchReady = hasValidZip && !loading && !loadError;
    let results = [];
    let outsideArea = false;
    if (searchReady) {
        results = findNearZip(allResources, searchedZip, 3);
        outsideArea = !hasZipCenter(searchedZip) && results.length === 0;
        results = applyFilters(results, foodType, day);
        addDistances(results, searchedZip);
        if (sortBy === 'distance') {
            results = sortByDistance(results);
        } else {
            results = sortByRelevance(results, day);
        }
    }

    const showResults = searchReady && !outsideArea;
    useEffect(() => {
        if (showResults) {
            rememberZip(searchedZip);
        }
    }, [showResults, searchedZip]);

    let pageClass = "food-search-page";
    if (!searchedZip) {pageClass += " food-search-home";}
    if (hasValidZip) {pageClass += " food-search-results";}

    return (
        <main className={pageClass}>
            <h1>{hasValidZip ? "Results for " + searchedZip : "Find Food Near You"}</h1>

            <div className="food-search-controls">
                <div className="food-search-row">
                    <ZipSearchBar id="page-zip" initialZip={searchedZip} onSearch={handleSearch} />
                    {hasValidZip && (
                        <button className="food-filter-toggle" type="button" aria-expanded={filtersOpen} aria-controls="filter-options" onClick={handleToggleFilters}>Filters</button>
                    )}
                    <SortMenu value={sortBy} onChange={handleSort} />
                    {hasValidZip && (
                        <div className="food-view-buttons">
                            <button type="button" aria-pressed={!isMapView} onClick={() => handleView("list")}>List</button>
                            <button type="button" aria-pressed={isMapView} onClick={() => handleView("map")}>Map</button>
                        </div>
                    )}
                </div>
                {hasValidZip && (
                    <FilterPanel appliedType={foodType} appliedDay={day} onApply={handleApplyFilters}
                        searchZip={searchedZip} isOpen={filtersOpen} onToggle={handleToggleFilters} showHeader={false} />
                )}
            </div>

            {hasValidZip && (
                <div className="food-applied-filters">
                    <span>{foodOption.label}</span>
                    {day && <span>{day}</span>}
                </div>
            )}
            {searchedZip && !hasValidZip && <p role="alert">Please enter 5-digit zip code.</p>}
            {loading &&  <p>Loading...</p>}
            {loadError && <p role="alert">{loadError}</p>}
            {!loading && !loadError && searchedZip === '' && (<p className="search-hint">Enter a ZIP code to find food near you.</p>)}
            {outsideArea && <p role="alert">Neighborly only covers the Greater Seattle area for now.</p>}
            {showResults && (
                <p className="food-result-count">
                    {results.length} {results.length === 1 ? 'place' : 'places'} found.
                </p>
            )}
            {showResults && (
                <div className={isMapView ? "food-map-results" : "food-list-results"}>
                    <ResultsList results={results} selectedResource={selectedResource} searchQuery={searchParams.toString()} isMapView={isMapView} onSelect={setSelectedResource} />
                    {isMapView && <ResourceMap zip={searchedZip} results={results} onSelect={setSelectedResource} selectedResource={selectedResource} searchQuery={searchParams.toString()} />}
                </div>
            )}
        </main>
    );
}

function ResultsList({ results, selectedResource, searchQuery, isMapView, onSelect }) {

    return (
        <section>
            {results.length === 0 && (
                <p>No resources found. Please try another zip code or change your filters.</p>
            )}
            <ul className="results-grid">
                {results.map((resource, index) => (
                    <li key={resource.id} className={isMapView && selectedResource && resource.id === selectedResource.id ? "resource-selected" : ""}>
                        <ResourceCard name={resource.name} category={resource.type} address={resource.address} photo={resource.photo}
                            resultNumber={isMapView ? index + 1 : null}
                            onSelect={isMapView ? () => onSelect(resource) : undefined}
                            selected={selectedResource ? resource.id === selectedResource.id : false}>
                            <div className="food-card-actions">
                                <p>Distance: {resource.distance === null ? 'Distance not available' : resource.distance.toFixed(1) + ' mi'}</p>
                                <Link className="food-details-link" to={"/resource-details/" + encodeURIComponent(resource.id) + "?" + searchQuery}
                                    onClick={(event) => {
                                        event.stopPropagation();
                                    }}>View details</Link>
                            </div>
                        </ResourceCard>
                    </li>
                ))}
            </ul>
        </section>
    );
}
