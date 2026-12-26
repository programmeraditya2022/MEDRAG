from decimal import Decimal

from pydantic import BaseModel, ConfigDict


class IngredientResponse(BaseModel):

    id: int
    generic_name: str

    model_config = ConfigDict(
        from_attributes=True
    )


class CompositionResponse(BaseModel):

    strength_value: Decimal
    strength_unit: str
    ingredient: IngredientResponse

    model_config = ConfigDict(
        from_attributes=True
    )


class MedicineResponse(BaseModel):

    id: int
    brand_name: str
    dosage_form: str
    manufacturer: str | None

    source_name: str
    source_reference: str
    is_verified: bool

    compositions: list[CompositionResponse]

    model_config = ConfigDict(
        from_attributes=True
    )


class MedicineSearchResult(BaseModel):

    medicine: MedicineResponse

    match_score: float

    match_type: str