/**
 * Current HerbAlly Open Data atomic release version and canonical citation IDs.
 * Kept in a zero-import leaf module so client components can display/record the
 * active release without pulling server-only cache helpers into client bundles.
 */
export const OPEN_DATA_DATASET_VERSION = "3.16.0";
export const EDITOR_ORCID_ID = "0009-0001-6688-8060";
export const EDITOR_ORCID_URL = `https://orcid.org/${EDITOR_ORCID_ID}`;
export const OPEN_DATA_ZENODO_RECORD_ID = "25345309";
export const OPEN_DATA_ZENODO_DOI = `10.5281/zenodo.${OPEN_DATA_ZENODO_RECORD_ID}`;
export const OPEN_DATA_ZENODO_DOI_URL = `https://doi.org/${OPEN_DATA_ZENODO_DOI}`;
export const OPEN_DATA_ZENODO_CONCEPT_DOI = "10.5281/zenodo.25345308";
export const OPEN_DATA_ZENODO_CONCEPT_DOI_URL = `https://doi.org/${OPEN_DATA_ZENODO_CONCEPT_DOI}`;
export const OPEN_DATA_ZENODO_RECORD_URL = `https://zenodo.org/records/${OPEN_DATA_ZENODO_RECORD_ID}`;
