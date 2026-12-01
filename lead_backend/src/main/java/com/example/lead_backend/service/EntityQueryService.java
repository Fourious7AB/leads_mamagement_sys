package com.example.lead_backend.service;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.stereotype.Service;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class EntityQueryService {

    private final MongoTemplate mongoTemplate;
    private final ObjectMapper objectMapper;

    public <T> List<T> find(
            Class<T> entityClass,
            String qJson,
            String sortParam,
            Integer limitParam,
            Integer skipParam,
            String fieldsParam
    ) {
        Query query = buildQuery(qJson);

        Sort sort = parseSort(sortParam);
        if (sort.isSorted()) {
            query.with(sort);
        }

        if (skipParam != null && skipParam > 0) {
            query.skip(skipParam);
        }
        int limit = (limitParam != null && limitParam > 0) ? Math.min(limitParam, 1000) : 200;
        query.limit(limit);

        if (fieldsParam != null && !fieldsParam.isBlank()) {
            for (String f : fieldsParam.split(",")) {
                String trimmed = mapFieldName(f.trim());
                if (!trimmed.isEmpty()) {
                    query.fields().include(trimmed);
                }
            }
        }

        return mongoTemplate.find(query, entityClass);
    }

    public <T> long count(Class<T> entityClass, String qJson) {
        return mongoTemplate.count(buildQuery(qJson), entityClass);
    }

    public <T> long deleteMany(Class<T> entityClass, Map<String, Object> filter) {
        Query query = buildQueryFromMap(filter);
        return mongoTemplate.remove(query, entityClass).getDeletedCount();
    }

    public Query buildQuery(String qJson) {
        if (qJson == null || qJson.isBlank()) {
            return new Query();
        }
        try {
            Map<String, Object> map = objectMapper.readValue(qJson, new TypeReference<>() {});
            return buildQueryFromMap(map);
        } catch (Exception ex) {
            return new Query();
        }
    }

    public Query buildQueryFromMap(Map<String, Object> map) {
        Query query = new Query();
        if (map == null || map.isEmpty()) {
            return query;
        }
        List<Criteria> criteriaList = new ArrayList<>();
        for (Map.Entry<String, Object> entry : map.entrySet()) {
            String field = mapFieldName(entry.getKey());
            Object value = entry.getValue();
            if (value instanceof Map<?, ?> opMap) {
                Criteria c = Criteria.where(field);
                for (Map.Entry<?, ?> op : opMap.entrySet()) {
                    String k = String.valueOf(op.getKey());
                    Object v = op.getValue();
                    switch (k) {
                        case "$in" -> {
                            if (v instanceof List<?> list) c = c.in(list);
                        }
                        case "$ne" -> c = c.ne(v);
                        case "$gt" -> c = c.gt(v);
                        case "$gte" -> c = c.gte(v);
                        case "$lt" -> c = c.lt(v);
                        case "$lte" -> c = c.lte(v);
                        default -> c = Criteria.where(field).is(value);
                    }
                }
                criteriaList.add(c);
            } else {
                criteriaList.add(Criteria.where(field).is(value));
            }
        }
        if (!criteriaList.isEmpty()) {
            query.addCriteria(new Criteria().andOperator(criteriaList.toArray(new Criteria[0])));
        }
        return query;
    }

    public Sort parseSort(String sortParam) {
        if (sortParam == null || sortParam.isBlank()) {
            return Sort.unsorted();
        }
        List<Sort.Order> orders = new ArrayList<>();
        for (String part : sortParam.split(",")) {
            String p = part.trim();
            if (p.isEmpty()) continue;
            if (p.startsWith("-")) {
                orders.add(Sort.Order.desc(mapFieldName(p.substring(1))));
            } else if (p.startsWith("+")) {
                orders.add(Sort.Order.asc(mapFieldName(p.substring(1))));
            } else {
                orders.add(Sort.Order.asc(mapFieldName(p)));
            }
        }
        return orders.isEmpty() ? Sort.unsorted() : Sort.by(orders);
    }

    private String mapFieldName(String field) {
        return "id".equals(field) ? "_id" : field;
    }
}
