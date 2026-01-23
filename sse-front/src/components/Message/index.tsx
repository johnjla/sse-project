interface Tag {
  label: string;
  variant: 'question' | 'help';
}

interface MessageProps {
  avatarUrl: string;
  name: string;
  timestamp: string;
  content: string;
  tags?: Tag[];
}

export const Message = ({ avatarUrl, name, timestamp, content, tags = [] }: MessageProps) => {
  const tagStyles = {
    question: 'bg-amber-100 text-amber-700 border-amber-200',
    help: 'bg-green-100 text-green-700 border-green-200',
  };

  return (
    <div className="flex gap-4 p-4">
      <img
        src={avatarUrl}
        alt={name}
        className="w-16 h-16 rounded-2xl object-cover flex-shrink-0"
      />
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-lg text-gray-900">{name}</span>
          <span className="text-gray-400 text-sm">{timestamp}</span>
        </div>
        <p className="text-gray-600">{content}</p>
        {tags.length > 0 && (
          <div className="flex gap-2 mt-1">
            {tags.map((tag) => (
              <span
                key={tag.label}
                className={`px-4 py-1 rounded-full text-sm font-medium border ${tagStyles[tag.variant]}`}
              >
                {tag.label}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};