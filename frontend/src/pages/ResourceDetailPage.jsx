import { useEffect, useState } from 'react';
import { ChevronLeft, Download, FileText } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { WorkspaceLayout } from '../components/layout/WorkspaceLayout';
import { EmptyState } from '../components/ui/EmptyState';
import { api } from '../services/api';

export function ResourceDetailPage() {
  const { id } = useParams();
  const [resource, setResource] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    setError('');
    api
      .resource(id)
      .then((data) => setResource(data.resource))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  return (
    <WorkspaceLayout>
      <div className="space-y-6">
        <Link
          to="/resources"
          className="-mb-3 inline-flex items-center gap-0.5 text-[15px] text-[#0066CC] hover:opacity-75"
        >
          <ChevronLeft className="-ml-1 h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
          Library
        </Link>

        {loading ? (
          <div className="py-16 text-center text-[14px] text-[#86868B]">Loading...</div>
        ) : error || !resource ? (
          <EmptyState icon={FileText} title={error || 'File not found'} />
        ) : (
          <div className="space-y-5">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="min-w-0">
                <p className="text-[13px] text-[#6E6E73]">
                  {[
                    resource.categoryName,
                    resource.programmeName,
                    resource.semesterName,
                    resource.subjectCode,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
                <h1 className="mt-1 text-[28px] font-semibold leading-[1.15] tracking-[-0.025em] text-[#1D1D1F] sm:text-[32px]">
                  {resource.title}
                </h1>
              </div>

              <a
                href={api.downloadUrl(resource.id)}
                className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-[#0071E3] px-4 text-[14px] font-medium text-white transition-colors hover:bg-[#0066CC]"
              >
                <Download className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                Download
              </a>
            </div>

            <div className="apple-surface overflow-hidden bg-[#F5F5F7]">
              <iframe
                title={resource.title}
                src={api.previewUrl(resource.id)}
                className="h-[75vh] w-full border-0"
              />
            </div>
          </div>
        )}
      </div>
    </WorkspaceLayout>
  );
}
