from datetime import date, datetime

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Date,
    DateTime,
    ForeignKey,
    String,
    Text,
    UniqueConstraint,
    func,
)

from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class KnowledgeSource(Base):
    __tablename__ = "knowledge_sources"

    __table_args__ = (
        UniqueConstraint(
            "source_key",
            "version",
            name="uq_knowledge_source_version",
        ),
        CheckConstraint(
            "version > 0",
            name="ck_knowledge_source_version",
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True)

    source_key: Mapped[str] = mapped_column(
        String(120),
        index=True,
    )

    publisher: Mapped[str] = mapped_column(String(100))

    title: Mapped[str] = mapped_column(String(500))

    url: Mapped[str] = mapped_column(Text)

    accessed_on: Mapped[date] = mapped_column(Date)

    version: Mapped[int]

    content_hash: Mapped[str] = mapped_column(
        String(64)
    )

    active: Mapped[bool] = mapped_column(
        Boolean,
        default=True,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
    )


class KnowledgeChunk(Base):
    __tablename__ = "knowledge_chunks"

    __table_args__ = (
        UniqueConstraint(
            "source_id",
            "chunk_key",
            name="uq_knowledge_chunk_key",
        ),
        CheckConstraint(
            "language IN ('en', 'hi')",
            name="ck_knowledge_language",
        ),
        CheckConstraint(
            "review_status IN "
            "('pending_review', 'approved', 'rejected')",
            name="ck_knowledge_review",
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True)

    source_id: Mapped[int] = mapped_column(
        ForeignKey("knowledge_sources.id"),
        index=True,
    )

    chunk_key: Mapped[str] = mapped_column(String(120))

    topic: Mapped[str] = mapped_column(
        String(120),
        index=True,
    )

    language: Mapped[str] = mapped_column(
        String(5),
        index=True,
    )

    content: Mapped[str] = mapped_column(Text)

    content_hash: Mapped[str] = mapped_column(
        String(64),
        index=True,
    )

    review_status: Mapped[str] = mapped_column(
        String(30),
        default="pending_review",
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
    )