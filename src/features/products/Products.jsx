import { useEffect, useMemo, useRef, useState } from "react";
import { m, useInView } from "framer-motion";
import ProductItem from "./ProductItem";
import MainButton from "../../ui/MainButton";
import ProductCardSkeleton from "./ProductCardSkeleton";
import { getProducts } from "../../services/apiProducts";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router";
import { getTotalCartQuantity } from "../cart/cartSlice";
import { GRID_STAGGER_CAP } from "../../utils/motion";

const MotionDiv = m.div;

const PRODUCT_GRID_CLASSES =
  "grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-4 gap-y-8 sm:gap-x-8 mb-8 w-full";
const SKELETON_COUNT = 8;

// `products`/`setProducts`/`loading`/`setLoading` are optional: pass them in
// (as ProductsPage does, sourced from the router loader) to control this
// component externally. Omit them to have it fetch and manage its own data
// (e.g. when embedded standalone on the home page).

const Products = ({
  category = null,
  sort = "newest",
  minPrice = null,
  maxPrice = null,
  setProducts: setProductsProp,
  products: productsProp,
  loading: loadingProp,
  setLoading: setLoadingProp,
  displayCount: displayCountProp,
  setDisplayCount: setDisplayCountProp,
  navigate: navigateProp,
  searchQuery = "",
  onClearFilters,
}) => {
  const isControlled = productsProp !== undefined;

  const [internalProducts, setInternalProducts] = useState([]);
  const [internalLoading, setInternalLoading] = useState(!isControlled);
  const [internalDisplayCount, setInternalDisplayCount] = useState(8);
  const internalNavigate = useNavigate();

  const products = isControlled ? productsProp : internalProducts;
  const setProducts = setProductsProp ?? setInternalProducts;
  const loading = loadingProp ?? internalLoading;
  const setLoading = setLoadingProp ?? setInternalLoading;
  const displayCount = displayCountProp ?? internalDisplayCount;
  const setDisplayCount = setDisplayCountProp ?? setInternalDisplayCount;
  const navigate = navigateProp ?? internalNavigate;

  const totalCartQuantity = useSelector(getTotalCartQuantity);

  // whileInView's cascade only reaches children that exist when it fires, so
  // cards added later via Load More would never animate in — drive the
  // reveal off useInView + `animate` instead, which does propagate to new
  // children. useInView's IntersectionObserver effect only runs once per ref
  // identity, and the grid doesn't exist on first render, so a plain useRef
  // would stay null forever; a callback ref backed by state gives it a new
  // identity once the grid actually mounts, letting the effect re-run.
  const [gridNode, setGridNode] = useState(null);
  const gridRef = useMemo(() => ({ current: gridNode }), [gridNode]);
  const isGridInView = useInView(gridRef, { once: true, amount: 0.1 });

  // The grid itself doesn't animate (no parent fade queued before the
  // cards); it only passes "initial"/"visible" down. Each card adds its own
  // stagger delay from the staggerIndex passed below.
  const cardParentVariants = { initial: {}, visible: {} };

  // Controlled mode: the route loader already applied the URL's filters, so
  // the data on mount is current — only re-fetch when the filters actually
  // change. Tracking the last-fetched key (rather than "skip the first
  // run") also stays correct under StrictMode's double effect run.
  const filterKey = JSON.stringify([category, sort, minPrice, maxPrice]);
  const lastFetchedKeyRef = useRef(isControlled ? filterKey : null);

  useEffect(() => {
    if (!isControlled) {
      const fetchInitial = async () => {
        setLoading(true);
        const data = await getProducts({ category, sort, minPrice, maxPrice });
        setProducts(data);
        setLoading(false);
      };
      fetchInitial();
      return;
    }

    // Falsy filter values still mean "show everything" per getProducts' contract.
    if (lastFetchedKeyRef.current === filterKey) return;
    lastFetchedKeyRef.current = filterKey;
    const fetchFiltered = async () => {
      setLoading(true);
      const data = await getProducts({ category, sort, minPrice, maxPrice });
      setProducts(data);
      setLoading(false);
    };
    fetchFiltered();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterKey, isControlled]);

  const handleLoadMore = () => {
    setDisplayCount((prev) => prev + 8);
  };

  const displayedProducts = products?.slice(0, displayCount);
  const hasMore = displayCount < products?.length;
  const hasActiveFilters =
    category || minPrice != null || maxPrice != null || searchQuery.trim();

  const handleViewCart = () => {
    navigate("/cart");
  };

  // Skeleton only on the true first load; a later refetch dims the stale
  // grid instead (getProducts never throws, so there's no error state here).
  if (loading && products.length === 0) {
    return (
      <div className="bg-ivory border-b border-stone">
        <section
          className="container-foundation flex flex-col"
          aria-busy="true"
          aria-label="Loading products"
        >
          <div className={PRODUCT_GRID_CLASSES}>
            {Array.from({ length: SKELETON_COUNT }, (_, index) => (
              <ProductCardSkeleton key={index} />
            ))}
          </div>
        </section>
      </div>
    );
  }

  // On the Shop page the route's <h1> already says "Shop", so the
  // "The Collection" heading is kept only for self-managed mode.
  const heading = isControlled ? (
    <h2 className="sr-only">Products</h2>
  ) : (
    <h2 className="text-[40px] font-serif font-medium text-espresso">
      The Collection
    </h2>
  );

  if (products.length === 0) {
    return (
      <section className="container-foundation flex flex-col items-center border-b border-stone">
        <div className="text-center my-16">
          {heading}
          <p className="text-taupe text-lg mt-4">
            {hasActiveFilters
              ? "No products match your current filters."
              : "No products available at the moment."}
          </p>
          {hasActiveFilters && onClearFilters && (
            <MainButton
              content="Clear all filters"
              variant="outline"
              size="small"
              className="mt-6 mx-auto"
              onClick={onClearFilters}
            />
          )}
        </div>
      </section>
    );
  }

  return (
    <div className="bg-ivory border-b border-stone">
      <section className="container-foundation flex flex-col ">
        {isControlled ? (
          heading
        ) : (
          <div className="text-center mb-16">{heading}</div>
        )}

        <div>
          <MotionDiv
            ref={setGridNode}
            variants={cardParentVariants}
            initial="initial"
            animate={isGridInView ? "visible" : "initial"}
            aria-busy={loading}
            className={`${PRODUCT_GRID_CLASSES} transition-opacity duration-200 ${
              loading ? "opacity-40 pointer-events-none" : "opacity-100"
            }`}
          >
            {displayedProducts.map((product, index) => (
              <ProductItem
                key={product.sku || product.id}
                product={product}
                // Restarts every GRID_STAGGER_CAP cards, so a "Load More"
                // batch staggers in like the first page.
                staggerIndex={index % GRID_STAGGER_CAP}
              />
            ))}
          </MotionDiv>
        </div>

        <div className="flex items-center justify-center my-8">
          {hasMore && (
            <MainButton
              content="Load More"
              variant="primary"
              onClick={handleLoadMore}
            />
          )}
          {totalCartQuantity > 0 && (
            <MainButton
              content={`View Bag (${totalCartQuantity})`}
              onClick={handleViewCart}
              className="ml-4"
              variant="outline"
            />
          )}
        </div>

        {!hasMore && products.length > 8 && (
          <p className="text-taupe mt-4">
            Showing all {products.length} products
          </p>
        )}
      </section>
    </div>
  );
};

export default Products;
