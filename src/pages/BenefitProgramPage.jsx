//Program page: a step-by-step guide to applying for one benefit program
//Text comes from the benefit_programs table in Supabase

import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import ResourceMap from '../components/ResourceMap';
import { loadProgramDetails } from '../services/benefits';
import { loadCheckedDocuments, saveCheckedDocuments } from '../utils/storage';
import './BenefitProgramPage.css';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const METHOD_LABELS = {
    online: 'Online',
    phone: 'By phone',
    in_person: 'In person',
    mail: 'By mail',
    none_needed: 'Nothing to apply for',
};

const PROGRAM_NAMES = {
    basic_food: 'Basic Food (SNAP/EBT)',
};

export default function BenefitProgramPage() {
    const { programId } = useParams();
    const [searchParams] = useSearchParams();
    const locationId = searchParams.get('location');
    const zip = searchParams.get('zip') || '';
    const [response, setResponse] = useState(null);

    useEffect(() => {
        let active = true;
        loadProgramDetails(programId, locationId, zip)
            .then((details) => {
                if (active) {
                    setResponse({ programId: programId, details: details });
                }
            })
            .catch(() => {
                if (active) {
                    setResponse({ programId: programId, failed: true });
                }
            });
        return () => {
            active = false;
        };
    }, [programId, locationId, zip]);

    const backLink = <Link to="/benefits-results">Back to results</Link>;

    if (!response || response.programId !== programId) {
        return <main>{backLink}<p>Loading...</p></main>;
    }
    if (response.failed) {
        return <main>{backLink}<p role="alert">Unable to load program details. Please try again.</p></main>;
    }
    if (!response.details) {
        return <main>{backLink}<h1>Program not found</h1><p role="alert">We could not find that program.</p></main>;
    }

    const { program, organization, location, hours } = response.details;
    const steps = program.apply_steps || [];

    return (
        <main className="benefit-program">
            {backLink}

            <div className="benefit-program-layout">
                <div className="benefit-program-content">
                    <h1>{program.name || 'Name not available'}</h1>
                    <p className="benefit-program-org">Offered by {organization && organization.name ? organization.name : 'an organization we could not load'}</p>
                    <p className="benefit-program-lead">{program.description || ''}</p>

                    {program.apply_window && <p className="benefit-program-note">{program.apply_window}</p>}
                    {program.unlocked_by && (
                        <p className="benefit-program-note">
                            This works with {PROGRAM_NAMES[program.unlocked_by] || 'another program'}.{' '}
                            <Link to={'/benefits/' + program.unlocked_by}>See how to get it</Link>
                        </p>
                    )}

                    <h2>What you get</h2>
                    <p>{program.benefit_value || 'Not available'}</p>

                    <h2>Who can get it</h2>
                    <p>{program.who_qualifies || 'Not available'}</p>

                    <h2>How to apply</h2>
                    <MethodList methods={program.apply_methods} />
                    {steps.length > 0 ? (
                        <ol className="benefit-program-steps">
                            {steps.map((step) => <li key={step}>{step}</li>)}
                        </ol>
                    ) : <p>Not available</p>}
                    {program.time_to_apply && <p><strong>How long it takes:</strong> {program.time_to_apply}</p>}

                    <h2>Documents to have ready</h2>
                    <DocumentChecklist key={program.id} programId={program.id} documents={program.documents} />
                </div>

                <aside className="benefit-program-sidebar">
                    <h2>Get started</h2>
                    {program.apply_url ? (
                        <p><a className="benefit-program-apply" href={program.apply_url} target="_blank" rel="noreferrer">Start on the official site</a></p>
                    ) : (
                        <p>There is nothing to apply for. Use your EBT card where this program is offered.</p>
                    )}
                    <ul className="benefit-program-contact">
                        <li>Phone: {program.phone ? <a href={'tel:' + program.phone}>{program.phone}</a> : 'Not available'}</li>
                        <li>Email: {program.email ? <a href={'mailto:' + program.email}>{program.email}</a> : 'Not available'}</li>
                        <li>Website: {program.website ? <a href={program.website} target="_blank" rel="noreferrer">Official page</a> : 'Not available'}</li>
                    </ul>

                    {location && (
                        <>
                            <h2>{location.searchable ? 'Visit in person' : 'Mailing address'}</h2>
                            <p>{location.name}<br />{location.address || 'Address not available'}</p>
                            {location.searchable && <LocationMap location={location} />}
                            {location.searchable && <HoursList hours={hours} />}
                        </>
                    )}
                </aside>
            </div>

            {program.info_checked_on && (
                <p className="benefit-program-checked">
                    Information checked on {formatDate(program.info_checked_on)}. Programs change, so confirm the details on the official page before you apply.
                </p>
            )}
        </main>
    );
}

function MethodList({ methods }) {
    if (!methods || methods.length === 0) {
        return null;
    }
    return (
        <ul className="benefit-program-methods" aria-label="Ways to apply">
            {methods.map((method) => <li key={method}>{METHOD_LABELS[method] || method}</li>)}
        </ul>
    );
}

//A checklist people can tick off. Ticks are saved in this browser, so they are still there next visit.
function DocumentChecklist({ programId, documents }) {
    const [checked, setChecked] = useState(() => loadCheckedDocuments(programId));

    if (!documents || documents.length === 0) {
        return <p>Not available</p>;
    }

    function toggle(doc) {
        let newChecked = [...checked, doc];
        if (checked.includes(doc)) {
            newChecked = checked.filter((item) => item !== doc);
        }
        setChecked(newChecked);
        saveCheckedDocuments(programId, newChecked);
    }

    const readyCount = documents.filter((doc) => checked.includes(doc)).length;

    return (
        <>
            <ul className="benefit-program-documents">
                {documents.map((doc) => (
                    <li key={doc}>
                        <label>
                            <input type="checkbox" checked={checked.includes(doc)} onChange={() => toggle(doc)} />
                            {doc}
                        </label>
                    </li>
                ))}
            </ul>
            <p aria-live="polite">{readyCount} of {documents.length} ready</p>
        </>
    );
}

function LocationMap({ location }) {
    const hasPlace = typeof location.latitude === 'number' && typeof location.longitude === 'number';
    if (!hasPlace) {
        return null;
    }

    const place = { id: location.id, name: location.name, address: location.address, lat: location.latitude, lng: location.longitude };
    const search = location.address || location.latitude + ',' + location.longitude;
    const googleMapsUrl = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(search);

    return (
        <div>
            <div className="benefit-program-map">
                <ResourceMap center={place} results={[place]} />
            </div>
            <p><a href={googleMapsUrl} target="_blank" rel="noreferrer">Open in Google Maps</a></p>
        </div>
    );
}

function HoursList({ hours }) {
    if (hours.length === 0) {
        return <p>Hours not available</p>;
    }
    return (
        <ul className="benefit-program-hours">
            {DAYS.map((day, index) => {
                const row = hours.find((item) => item.weekday === index + 1);
                return (
                    <li key={day}>
                        {day}: {row ? formatTime(row.opens_at) + ' to ' + formatTime(row.closes_at) : 'Closed'}
                    </li>
                );
            })}
        </ul>
    );
}

function formatTime(time) {
    const hour = Number(time.slice(0, 2));
    const minutes = time.slice(3, 5);
    let suffix = 'AM';
    if (hour >= 12) {
        suffix = 'PM';
    }
    let hour12 = hour % 12;
    if (hour12 === 0) {
        hour12 = 12;
    }
    return hour12 + ':' + minutes + ' ' + suffix;
}

function formatDate(text) {
    const [year, month, day] = text.split('-').map(Number);
    return new Date(year, month - 1, day).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
}
